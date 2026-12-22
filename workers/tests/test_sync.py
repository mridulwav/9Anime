import xml.etree.ElementTree as ET

import httpx
import pytest

import db
from generate_sitemap import build_sitemap_urls, create_sitemap_files
from model.anim_model import Anime
from model.episode_model import Episode
from providers.anikoto import fetch_recent_anime
from providers.anikoto_search_scrapper import search_anime
from providers.automatic_popular_scrapper import _title_variants
from providers.trending_now import fetch_trending_now, publish
from transport import read


def test_anime_normalization():
    anime = Anime.from_api(
        {
            "id": 3,
            "title": "Cats &amp; Dogs",
            "slug": "cats-dogs",
            "terms_by_type": {"genre": ["Fantasy", "Fantasy"], "studios": "A &amp; B"},
            "score": "nan",
            "ani_id": "None",
        },
        "demo",
    )
    assert anime.title == "Cats & Dogs" and anime.ani_id is None and anime.score is None
    assert anime.genres == ["Fantasy"] and anime.studios == ["A & B"]
    assert _title_variants({"title": {"romaji": "Star!!", "english": "STAR"}}) == [
        "STAR"
    ]


@pytest.mark.parametrize("number", ["nan", "inf", -1])
def test_invalid_numbers(number):
    with pytest.raises(ValueError):
        Episode.from_api({"id": 7, "number": number})


def test_invalid_urls():
    ep = Episode.from_api(
        {
            "id": 12,
            "number": "1.5",
            "embed_url": {
                "sub": "javascript:alert(0)",
                "dub": "https://video.invalid/1",
            },
        }
    )
    assert ep.sub_url is None and ep.dub_url and ep.number == 1.5


def test_retry_after_and_permanent_errors(monkeypatch):
    wait = []
    monkeypatch.setattr("transport.time.sleep", wait.append)
    statuses = iter([429, 503, 200, 404])
    with httpx.Client(
        transport=httpx.MockTransport(
            lambda _: httpx.Response(next(statuses), headers={"Retry-After": "2"})
        )
    ) as client:
        assert read(client, "https://provider.invalid").status_code == 200
        with pytest.raises(httpx.HTTPStatusError):
            read(client, "https://provider.invalid")
    assert wait == [2, 2]


def test_sync_limits_and_normalizes(monkeypatch):
    monkeypatch.setenv("ANIKOTO_BASE_URL", "https://provider.invalid")
    calls = []
    saved = []

    def mock(req):
        calls.append(req.url.path)
        if req.url.path == "/recent-anime":
            return httpx.Response(200, json={"data": [{"id": 1}, {"id": 1}]})
        return httpx.Response(
            200,
            json={
                "data": {
                    "anime": {"id": "1", "title": "Test", "slug": "test"},
                    "episodes": [{}, {"id": "2", "number": 1}],
                }
            },
        )

    with httpx.Client(transport=httpx.MockTransport(mock)) as client:
        assert (
            fetch_recent_anime(
                client, max_pages=1, delay=0, save=lambda a, e: saved.append((a, e))
            )
            == 1
        )
        assert len(saved[0][1]) == 1
        assert calls == ["/recent-anime", "/series/1"]
        with pytest.raises(RuntimeError, match="repeated"):
            fetch_recent_anime(client, max_pages=2, delay=0, save=lambda a, e: None)


def test_series_holes_and_missing_tracks_are_repaired_without_reinserting(monkeypatch):
    writes = []
    existing = {
        1: {
            "id": 10,
            "episode_number": 1,
            "title": "Start",
            "episode_sources": [
                {
                    "id": 103,
                    "language_type": "sub",
                    "source_name": "demo",
                    "sub_url": "https://old.invalid",
                }
            ],
        },
        3: {"id": 12, "episode_number": 3, "title": "End", "episode_sources": []},
    }

    def request(method, table, *, payload, params=None):
        writes.append((method, table, payload))
        return [{"id": 100 + len(writes), **payload}]

    monkeypatch.setattr(db, "_request", request)
    monkeypatch.setattr(db, "save_anime", lambda _: 7)
    monkeypatch.setattr(db, "existing_episodes", lambda _: existing)
    anime = Anime("1", "demo", "Star", "star")
    entries = [
        Episode.from_api(
            {
                "id": n,
                "number": n,
                "embed_url": {
                    "sub": "https://new.invalid/sub",
                    "dub": "https://new.invalid/dub",
                }
                if n == 1
                else {},
            }
        )
        for n in [1, 2, 3]
    ]
    db.save_anime_with_episodes(anime, entries)
    assert [(m, t) for m, t, _ in writes] == [
        ("PATCH", "episode_sources"),
        ("POST", "episode_sources"),
        ("POST", "episodes"),
    ]
    assert writes[1][2]["language_type"] == "dub"
    assert writes[2][2]["episode_number"] == 2
    writes.clear()
    db.save_anime_with_episodes(anime, entries)
    assert not writes


def test_invalid_trending_response_does_not_clear_existing():
    calls = []

    def incomplete(method, *args, **kwargs):
        calls.append(method)
        return []

    with pytest.raises(RuntimeError):
        publish([2, 1], incomplete)
    assert calls == ["GET", "POST"]
    with (
        httpx.Client(
            transport=httpx.MockTransport(
                lambda _: httpx.Response(
                    200, json={"errors": [{"message": "slow down"}]}
                )
            )
        ) as client,
        pytest.raises(ValueError),
    ):
        fetch_trending_now(client)


def test_trending_noop_and_order():
    calls = []

    def mock(method, table, **kwargs):
        calls.append((method, kwargs))
        if method == "GET":
            return [{"ani_id": 17}, {"ani_id": 18}]
        if method == "POST":
            return [dict(r, id=i + 50) for i, r in enumerate(kwargs["payload"])]

    publish([17, 18], mock)
    assert len(calls) == 1
    publish([18, 17], mock)
    assert calls[-2][1]["payload"] == [{"ani_id": 17}, {"ani_id": 18}]
    assert calls[-1] == (
        "DELETE",
        {"params": {"id": "lt.50"}, "prefer": "return=minimal"},
    )


def test_search_limits_domain_and_deduplicates():
    html = '<a href="/watch/star?x=1">Star</a><a href="/watch/star">Star</a><a href="https://elsewhere.invalid/watch/moon">Other</a>'
    with httpx.Client(
        transport=httpx.MockTransport(
            lambda _: httpx.Response(200, json={"result": {"html": html}})
        )
    ) as client:
        results = search_anime(client, "star")
    assert [a["slug"] for a in results] == ["star"]


def test_sitemap_is_valid_and_avoids_duplicate_or_unsafe_slugs():
    urls, skipped = build_sitemap_urls(
        [
            {"id": 1, "slug": "test", "genres": ["Action & Drama"], "studios": ["A B"]},
            {"id": 2, "slug": "../bad"},
            {"id": 3, "slug": "repeat"},
            {"id": 4, "slug": "repeat"},
        ]
    )
    assert skipped == 3
    assert any("Action%20%26%20Drama" in u for u in urls)
    assert any("studio/A%20B" in u for u in urls)
    files = create_sitemap_files(urls)
    assert ET.fromstring(files["sitemap_index.xml"]).tag.endswith("sitemapindex")
    assert len(ET.fromstring(files["sitemap-1.xml"])) == len(urls)
