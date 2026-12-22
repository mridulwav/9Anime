import math
import re
from dataclasses import dataclass, field
from html import unescape


def _integer_or_none(value: object) -> int | None:
    if value is None or value == "":
        return None
    try:
        return int(value)
    except (ValueError, TypeError, OverflowError):
        return None


def _float_or_none(value: object) -> float | None:
    if value is None or value == "":
        return None
    try:
        number = float(value)
        return number if math.isfinite(number) else None
    except (ValueError, TypeError, OverflowError):
        return None


def _text_or_none(value: object) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return None if text in ("", "None") else text


def labels(values):
    if isinstance(values, str):
        values = [values]
    if not isinstance(values, list):
        return []
    return list(
        dict.fromkeys(
            unescape(v.strip()) for v in values if isinstance(v, str) and v.strip()
        )
    )


@dataclass
class Anime:
    source_id: str
    source: str
    title: str
    slug: str
    year: int | None = None
    description: str | None = None
    aired_on: str | None = None
    poster: str | None = None
    status: str | None = None
    background_image: str | None = None
    genres: list[str] = field(default_factory=list)
    studios: list[str] = field(default_factory=list)
    rating: str | None = None
    is_dub: int | None = None
    is_sub: int | None = None
    duration: str | None = None
    score: float | None = None
    anime_type: str | None = None
    mal_id: int | None = None
    ani_id: int | None = None
    s_id: int | None = None

    @classmethod
    def from_api(cls, data: dict, source: str) -> "Anime":
        if (
            not isinstance(data, dict)
            or not data.get("id")
            or not isinstance(data.get("title"), str)
            or not data["title"].strip()
        ):
            raise ValueError("Invalid series identity")
        if (
            not isinstance(data.get("slug"), str)
            or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", data["slug"])
            or len(data["slug"]) > 200
        ):
            raise ValueError("Invalid series slug")
        terms = data.get("terms_by_type") or {}
        if not isinstance(terms, dict):
            raise TypeError("Invalid series terms")
        anime_types = terms.get("type") or []
        if isinstance(anime_types, str):
            anime_types = [anime_types]

        return cls(
            source_id=str(data["id"]),
            source=source,
            year=data.get("year"),
            title=unescape(data["title"].strip()),
            slug=data["slug"],
            description=data.get("description"),
            aired_on=data.get("aired"),
            poster=data.get("poster"),
            status=data.get("status"),
            background_image=data.get("background_image"),
            genres=labels(terms.get("genre")),
            studios=labels(terms.get("studios")),
            rating=_text_or_none(data.get("rating")),
            is_dub=_integer_or_none(data.get("is_dub")),
            is_sub=_integer_or_none(data.get("is_sub")),
            duration=_text_or_none(data.get("duration")),
            score=_float_or_none(data.get("score")),
            anime_type=", ".join(str(item) for item in anime_types) or None,
            mal_id=_integer_or_none(data.get("mal_id")),
            ani_id=_integer_or_none(data.get("ani_id")),
            s_id=_integer_or_none(data.get("s_id")),
        )
