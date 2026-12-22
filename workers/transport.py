"""Retry upstream reads, including read-only GraphQL queries. Never replay inserts."""

import time
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime

import httpx

TRANSIENT = {408, 429, 500, 502, 503, 504}


def delay(header, attempt):
    if header:
        try:
            return max(0, int(header))
        except ValueError:
            try:
                return max(
                    0,
                    (parsedate_to_datetime(header) - datetime.now(UTC)).total_seconds(),
                )
            except (ValueError, TypeError, OverflowError):
                pass
    return 2**attempt


def read(client: httpx.Client, url: str, *, method="GET", **kwargs) -> httpx.Response:
    for attempt in range(4):
        try:
            response = client.request(method, url, **kwargs)
            if response.status_code not in TRANSIENT or attempt == 3:
                response.raise_for_status()
                return response
            seconds = delay(response.headers.get("Retry-After"), attempt)
            if seconds > 120:
                response.raise_for_status()
        except httpx.TransportError:
            if attempt == 3:
                raise
            seconds = delay(None, attempt)
        time.sleep(seconds)
    raise RuntimeError("Retry limit reached")
