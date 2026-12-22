import atexit
import os
from functools import lru_cache
from pathlib import Path
from typing import Any

import httpx
from dotenv import load_dotenv

from model.anim_model import Anime
from model.episode_model import Episode
from transport import read

WORKERS_DIRECTORY = Path(__file__).resolve().parent
load_dotenv(WORKERS_DIRECTORY / ".env")
load_dotenv(WORKERS_DIRECTORY / "providers" / ".env")
load_dotenv(WORKERS_DIRECTORY.parent / ".env")

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_API_KEY = (
    os.getenv("SUPABASE_SECRET_KEY")
    or os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    or os.getenv("SUPABASE_PUBLISHABLE_KEY")
)


@lru_cache
def _client():
    if not SUPABASE_URL or not SUPABASE_API_KEY:
        raise RuntimeError("Set SUPABASE_URL and a Supabase API key before syncing")
    client = httpx.Client(
        base_url=SUPABASE_URL.rstrip("/") + "/rest/v1/",
        headers={"apikey": SUPABASE_API_KEY},
        timeout=20,
    )
    atexit.register(client.close)
    return client


def _request(
    method: str,
    table: str,
    *,
    params=None,
    payload=None,
    prefer="return=representation",
) -> list[dict[str, Any]]:
    client = _client()
    if method == "GET":
        response = read(client, table, params=params)
    else:
        response = client.request(
            method, table, headers={"Prefer": prefer}, params=params, json=payload
        )
        response.raise_for_status()
    if not response.content:
        return []
    rows = response.json()
    if not isinstance(rows, list):
        raise TypeError(f"Unexpected response for {table}")
    return rows


def _save_row(
    table: str,
    lookup: dict[str, str],
    payload: dict[str, Any],
) -> int:
    existing = _request(
        "GET",
        table,
        params={**lookup, "select": "id," + ",".join(payload)},
    )

    if len(existing) > 1:
        raise RuntimeError(f"Ambiguous {table} match")
    if existing:
        row_id = existing[0]["id"]
        payload = {
            key: value
            for key, value in payload.items()
            if existing[0].get(key) != value
        }
        if not payload:
            return row_id
        updated = _request(
            "PATCH",
            table,
            params={"id": f"eq.{row_id}", "select": "id"},
            payload=payload,
        )
        if not updated:
            raise RuntimeError(f"Could not update {table}")
        return updated[0]["id"]

    inserted = _request("POST", table, payload=payload)
    if not inserted:
        raise RuntimeError(f"Supabase did not return the inserted {table} row")
    return inserted[0]["id"]


def save_anime(anime: Anime) -> int:
    payload: dict[str, Any] = {
        "source_id": anime.source_id,
        "source": anime.source,
        "title": anime.title,
        "slug": anime.slug,
        "description": anime.description,
        "aired_on": anime.aired_on,
        "poster": anime.poster,
        "status": anime.status,
        "background_image": anime.background_image,
        "genres": anime.genres,
        "studios": anime.studios,
    }
    metadata = {
        "rating": anime.rating,
        "is_dub": anime.is_dub,
        "is_sub": anime.is_sub,
        "duration": anime.duration,
        "score": anime.score,
        "type": anime.anime_type,
        "mal_id": anime.mal_id,
        "ani_id": anime.ani_id,
        "s_id": anime.s_id,
    }
    payload.update(
        {field: value for field, value in metadata.items() if value is not None}
    )

    # A sparse provider response must not erase existing artwork or tags.
    payload = {k: v for k, v in payload.items() if v not in (None, "", [])}
    return _save_row(
        "anime",
        {
            "source_id": f"eq.{anime.source_id}",
            "source": f"eq.{anime.source}",
        },
        payload,
    )


def existing_episodes(anime_id: int):
    """Load metadata and language tracks together, including series over 1,000 episodes."""
    found = {}
    last_id = 0
    while True:
        batch = _request(
            "GET",
            "episodes",
            params={
                "anime_id": f"eq.{anime_id}",
                "id": f"gt.{last_id}",
                "order": "id.asc",
                "limit": "500",
                "select": "id,title,jp_title,episode_number,episode_sources(id,source_name,language_type,sub_url,dub_url,episode_embed_id)",
            },
        )
        for row in batch:
            number = float(row["episode_number"])
            if number in found or row["id"] <= last_id:
                raise RuntimeError("Duplicate or out-of-order episode data")
            last_id = row["id"]
            found[number] = row
        if len(batch) < 500:
            return found


def save_episode(
    anime_id: int, episode: Episode, source_name: str, row: dict | None = None
) -> dict:
    if row is None:
        payload = {
            "anime_id": anime_id,
            "source_episode_id": episode.source_id,
            "episode_number": episode.number,
            "title": episode.title,
            "jp_title": episode.jp_title,
        }
        if episode.updated_at:
            payload["updated_at"] = episode.updated_at
        inserted = _request("POST", "episodes", payload=payload)
        if not inserted:
            raise RuntimeError("Episode insert returned no id")
        row = {**inserted[0], "episode_sources": []}
    else:
        changes = {
            field: value
            for field, value in (
                ("title", episode.title),
                ("jp_title", episode.jp_title),
            )
            if value and row.get(field) != value
        }
        if changes and not (
            len(changes) == 1 and changes.get("title") == f"Episode {episode.number:g}"
        ):
            _request(
                "PATCH", "episodes", params={"id": f"eq.{row['id']}"}, payload=changes
            )
            row.update(changes)

    for language, url in [("sub", episode.sub_url), ("dub", episode.dub_url)]:
        if not url:
            continue
        tracks = row["episode_sources"]
        old = next(
            (
                s
                for s in tracks
                if s["source_name"] == source_name and s["language_type"] == language
            ),
            None,
        )
        changes = {language + "_url": url}
        if episode.episode_embed_id is not None:
            changes["episode_embed_id"] = str(episode.episode_embed_id)
        if old:
            if any(old.get(key) != value for key, value in changes.items()):
                _request(
                    "PATCH",
                    "episode_sources",
                    params={"id": f"eq.{old['id']}"},
                    payload=changes,
                )
                old.update(changes)
        else:
            inserted = _request(
                "POST",
                "episode_sources",
                payload={
                    "episode_id": row["id"],
                    "source_name": source_name,
                    "language_type": language,
                    **changes,
                },
            )
            if not inserted:
                raise RuntimeError("No source returned")
            tracks.append(inserted[0])
    return row


def save_anime_with_episodes(anime: Anime, episodes: list[Episode]) -> int:
    anime_id = save_anime(anime)
    if episodes:
        existing = existing_episodes(anime_id)
        for ep in sorted(episodes, key=lambda ep: ep.number):
            existing[ep.number] = save_episode(
                anime_id, ep, anime.source, existing.get(ep.number)
            )
    return anime_id
