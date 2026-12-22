"""Publish a complete AniList ranking using the worker's existing REST client."""

import sys
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from db import _request
from transport import read

QUERY = """query { Page(page:1,perPage:40) {
 media(sort:TRENDING_DESC,type:ANIME,isAdult:false){id}
} }"""


def fetch_trending_now(client):
    payload = read(
        client, "https://graphql.anilist.co", method="POST", json={"query": QUERY}
    ).json()
    if not isinstance(payload, dict) or payload.get("errors"):
        raise ValueError("Trending query failed")
    media = ((payload.get("data") or {}).get("Page") or {}).get("media")
    if not isinstance(media, list) or not media:
        raise ValueError("Empty trending feed")
    if any(
        not isinstance(item, dict) or type(item.get("id")) is not int or item["id"] <= 0
        for item in media
    ):
        raise ValueError("Invalid AniList id")
    return list(dict.fromkeys(item["id"] for item in media))


def publish(ids, request=_request):
    if not ids:
        raise ValueError("Cannot publish an empty ranking")
    previous = request(
        "GET",
        "trending",
        params={"select": "ani_id", "order": "created_at.desc,id.desc", "limit": "100"},
    )
    if ids == [row["ani_id"] for row in previous]:
        return
    # Insert first so a provider outage or failed write never clears the working feed.
    # The API reads descending ids to break timestamp ties in a batch.
    saved = request("POST", "trending", payload=[{"ani_id": i} for i in reversed(ids)])
    if len(saved) != len(ids) or {r["ani_id"] for r in saved} != set(ids):
        raise RuntimeError("Incomplete ranking write, retaining previous rows")
    first = min(row["id"] for row in saved)
    request("DELETE", "trending", params={"id": f"lt.{first}"}, prefer="return=minimal")


if __name__ == "__main__":
    with httpx.Client(timeout=20) as client:
        ids = fetch_trending_now(client)
    publish(ids)
    print(f"Trending updated: {len(ids)} titles")
