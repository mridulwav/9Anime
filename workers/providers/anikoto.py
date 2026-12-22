"""Sync the recent feed. Run from workers with python providers/anikoto.py."""

import os
import re
import sys
import time
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from db import save_anime_with_episodes
from model.anim_model import Anime
from model.episode_model import Episode
from transport import read


def endpoint():
    base = os.getenv("ANIKOTO_BASE_URL")
    if not base:
        raise RuntimeError("Set ANIKOTO_BASE_URL")
    return base.rstrip("/")


def source_of(payload, default="anikoto"):
    domains = payload.get("anikoto_domains")
    if (
        isinstance(domains, list)
        and domains
        and isinstance(domains[0], str)
        and domains[0].strip()
    ):
        return domains[0].strip()
    return default


def get_series(
    client: httpx.Client, source_id: str, source: str | None = None
) -> tuple[Anime, list[Episode]]:
    if not re.fullmatch(r"[A-Za-z0-9_-]{1,100}", source_id):
        raise ValueError("Invalid source id")
    result = read(client, f"{endpoint()}/series/{source_id}").json()
    data = result.get("data") if isinstance(result, dict) else None
    if not isinstance(data, dict) or not isinstance(data.get("episodes", []), list):
        raise TypeError("Invalid series data")
    anime = Anime.from_api(data.get("anime"), source or source_of(result))
    if anime.source_id != source_id:
        raise ValueError("Mismatched series id")
    episodes = []
    for row in data.get("episodes", []):
        try:
            episodes.append(Episode.from_api(row))
        except (KeyError, ValueError, TypeError, OverflowError) as exc:
            print(f"Skipping malformed episode for {source_id}: {exc}")
    if data.get("episodes") and not episodes:
        raise ValueError("No valid episodes in non-empty response")
    return anime, episodes


def fetch_recent_anime(
    client: httpx.Client,
    *,
    start=1,
    max_pages=500,
    delay=0.6,
    save=save_anime_with_episodes,
):
    seen = set()
    failures = 0
    pages = set()
    for page in range(start, start + max_pages):
        payload = read(
            client, endpoint() + "/recent-anime", params={"page": page, "per_page": 40}
        ).json()
        if not isinstance(payload, dict) or not isinstance(payload.get("data"), list):
            raise TypeError("Invalid recent feed")
        items = payload["data"]
        if not items:
            break
        ids = tuple(
            str(item.get("id") or "") if isinstance(item, dict) else ""
            for item in items
        )
        if ids in pages:
            raise RuntimeError("Provider repeated a page, aborting sync")
        pages.add(ids)
        for source_id in ids:
            if not source_id:
                failures += 1
                continue
            if source_id in seen:
                continue
            seen.add(source_id)
            time.sleep(delay)
            try:
                anime, episodes = get_series(client, source_id, source_of(payload))
                save(anime, episodes)
            except (
                ValueError,
                KeyError,
                TypeError,
                RuntimeError,
                httpx.HTTPError,
            ) as exc:
                if isinstance(
                    exc, httpx.HTTPStatusError
                ) and exc.response.status_code in {401, 403, 429}:
                    raise
                print(f"Failed series {source_id}: {exc}", file=sys.stderr)
                failures += 1
        print(
            f"Page {page}: {len(seen)} distinct series, {failures} failures.",
            flush=True,
        )
        pagination = payload.get("pagination") or {}
        last = pagination.get("total_pages") if isinstance(pagination, dict) else None
        if payload.get("has_next_page") is False or (
            isinstance(last, int) and page >= last
        ):
            break
    if failures:
        raise RuntimeError(f"Sync incomplete: {failures} series failed")
    return len(seen)


if __name__ == "__main__":
    with httpx.Client(timeout=20) as client:
        total = fetch_recent_anime(
            client,
            start=int(os.getenv("START_PAGE", "1")),
            max_pages=int(os.getenv("MAX_PAGES", "500")),
        )
        if not total:
            raise SystemExit("No recent anime returned")
