from dataclasses import dataclass
from math import isfinite
from urllib.parse import urlsplit


def valid_url(value):
    if not isinstance(value, str):
        return None
    try:
        parts = urlsplit(value.strip())
        if parts.scheme == "https" and parts.hostname and not parts.username:
            return value.strip()
    except ValueError:
        pass
    return None


@dataclass
class Episode:
    source_id: str
    title: str
    jp_title: str
    number: float
    episode_embed_id: str | None
    sub_url: str | None
    dub_url: str | None
    updated_at: str | None

    @classmethod
    def from_api(cls, data: dict) -> "Episode":
        if not isinstance(data, dict) or not data.get("id"):
            raise ValueError("Missing episode id")
        number = float(data["number"])
        if not isfinite(number) or number < 0:
            raise ValueError("Invalid episode number")
        urls = data.get("embed_url") or {}
        if not isinstance(urls, dict):
            raise TypeError("Invalid source format")
        return cls(
            source_id=str(data["id"]),
            title=data.get("title") or f"Episode {number:g}",
            jp_title=data.get("jp_title") or "",
            number=number,
            episode_embed_id=data.get("episode_embed_id"),
            sub_url=valid_url(urls.get("sub")),
            dub_url=valid_url(urls.get("dub")),
            updated_at=data.get("updated_at"),
        )
