import os
import sys
import time
from pathlib import Path
from urllib.parse import urljoin, urlsplit

import httpx
from bs4 import BeautifulSoup

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from db import save_anime_with_episodes
from providers.anikoto import get_series
from transport import read

BASE_URL = os.getenv("ANIKOTO_SITE_URL", "https://anikoto.cz").rstrip("/")

HEADERS = {
    "User-Agent": "AnimeMetadataResearch/1.0",
    "X-Requested-With": "XMLHttpRequest",
    "Accept": "application/json, text/html",
}
MAX_RESULTS = 2


def search_anime(client: httpx.Client, keyword: str) -> list[dict]:
    """Search Anikoto and extract anime titles and page URLs."""

    response = read(
        client,
        f"{BASE_URL}/ajax/anime/search",
        params={"keyword": keyword},
        headers=HEADERS,
    )
    response.raise_for_status()

    payload = response.json()
    result = payload.get("result") if isinstance(payload, dict) else None
    if not isinstance(result, dict) or not isinstance(result.get("html"), str):
        raise TypeError("Invalid search response")
    html = result["html"]

    soup = BeautifulSoup(html, "html.parser")
    results = []
    seen_urls = set()

    for anchor in soup.select("a[href*='/watch/']"):
        url = (
            urlsplit(urljoin(BASE_URL, anchor.get("href", "")))
            ._replace(query="", fragment="")
            .geturl()
        )

        # Avoid duplicate links and unrelated domains.
        if not url.startswith(BASE_URL + "/watch/"):
            continue

        if url in seen_urls:
            continue

        seen_urls.add(url)

        # Prefer the title element used in the search result card.
        title_node = anchor.select_one(".name")
        title = (
            title_node.get_text(" ", strip=True)
            if title_node
            else anchor.get("title") or anchor.get_text(" ", strip=True)
        )

        if title:
            results.append(
                {
                    "title": title,
                    "url": url,
                    "slug": url.rstrip("/").split("/")[-1],
                    "source_id": None,
                }
            )

    return results


def resolve_anime_id(client: httpx.Client, page_url: str) -> str | None:
    """Extract the numeric ID from an anime's page HTML."""

    response = read(
        client,
        page_url,
        headers={"User-Agent": HEADERS["User-Agent"]},
    )
    response.raise_for_status()

    soup = BeautifulSoup(response.text, "html.parser")
    node = soup.select_one("#watch-main[data-id]")

    if node is None:
        return None

    return node.get("data-id")


def main():
    keyword = input("Enter anime to search: ").strip()

    if not keyword:
        print("Please enter a search keyword.")
        return

    with httpx.Client(timeout=20.0, follow_redirects=True) as client:
        try:
            results = search_anime(client, keyword)
        except (httpx.HTTPError, ValueError) as error:
            raise SystemExit(f"Search failed: {error}")

        if not results:
            print("No results found.")
            return

        failures = 0
        results = results[:MAX_RESULTS]
        for index, anime in enumerate(results):
            try:
                anime["source_id"] = resolve_anime_id(client, anime["url"])
                print(
                    f"[{index + 1}/{len(results)}] "
                    f"{anime['title']}: {anime['source_id']}"
                )

                if anime["source_id"] is not None:
                    mapped_anime, episodes = get_series(client, anime["source_id"])
                    database_anime_id = save_anime_with_episodes(mapped_anime, episodes)
                    print(
                        f"  Saved anime and episodes (database ID: {database_anime_id})"
                    )
                    print(f"  Description: {mapped_anime.description}")
                    print(f"  Total episodes found: {len(episodes)}")
                else:
                    raise ValueError("Missing source id")
            except (
                httpx.HTTPError,
                KeyError,
                TypeError,
                ValueError,
                RuntimeError,
            ) as error:
                failures += 1
                print(f"Failed to process {anime['title']}: {error}")

            # Keep requests sequential and avoid hammering the site.
            if index < len(results) - 1:
                time.sleep(1.0)
        if failures:
            raise SystemExit(1)


if __name__ == "__main__":
    main()
