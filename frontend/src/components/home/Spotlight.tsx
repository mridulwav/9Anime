import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Info,
  Pause,
  Play,
  Sparkles,
  Star,
  Bookmark,
} from "lucide-react";
import "./Spotlight.css";
import { getPopularAnime } from "../../services/homeservice";
import type { Anime, PopularAnimeItem } from "../../types/anime";
import { Link } from "react-router-dom";
import { addToWishlist, getWishlist } from "../../services/wishlist";

function toPlainText(html: string) {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p\s*>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

export default function Spotlight() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [wishlistedIds, setWishlistedIds] = useState(
    () => new Set(getWishlist().map((anime) => anime.id)),
  );

  const {
    data: animeList = [],
    isPending: loading,
    error,
  } = useQuery<PopularAnimeItem[]>({
    queryKey: ["popular-anime", 10, 0],
    queryFn: async () => {
      const response = await getPopularAnime(10, 0);
      return response.data;
    },
  });

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPauseState = () => setIsPaused(preference.matches);

    syncPauseState();
    preference.addEventListener("change", syncPauseState);
    return () => preference.removeEventListener("change", syncPauseState);
  }, []);

  useEffect(() => {
    if (animeList.length <= 1 || isPaused) return;

    const timer = setInterval(() => {
      setActiveIndex((activeIndex) => (activeIndex + 1) % animeList.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [animeList.length, isPaused]);

  if (loading) {
    return (
      <section
        className="spotlight spotlight-loading"
        aria-label="Anime spotlight"
        aria-busy="true"
      >
        <div className="spotlight-loading-content" aria-hidden="true">
          <span className="spotlight-skeleton spotlight-skeleton-eyebrow" />
          <span className="spotlight-skeleton spotlight-skeleton-title" />
          <span className="spotlight-skeleton spotlight-skeleton-meta" />
          <span className="spotlight-skeleton spotlight-skeleton-copy" />
          <span className="spotlight-skeleton spotlight-skeleton-copy spotlight-skeleton-copy-short" />
          <span className="spotlight-skeleton spotlight-skeleton-button" />
        </div>
        <span className="spotlight-loading-label" role="status">
          Loading spotlight...
        </span>
      </section>
    );
  }

  if (error) {
    return (
      <section className="spotlight spotlight-state" role="alert">
        <p>
          {error instanceof Error ? error.message : "Failed to load spotlight"}
        </p>
      </section>
    );
  }

  const current = animeList[activeIndex];
  if (!current) return null;

  const isWishlisted = wishlistedIds.has(current.id);

  const saveCurrentAnime = () => {
    addToWishlist(current as Anime);
    setWishlistedIds((ids) => new Set(ids).add(current.id));
  };

  const previousAnime = () => {
    setActiveIndex((index) => (index === 0 ? animeList.length - 1 : index - 1));
  };
  const nextAnime = () => {
    setActiveIndex((index) => (index === animeList.length - 1 ? 0 : index + 1));
  };
  const animeUrl = `/anime/${current.slug}`;
  const rotationLabel = isPaused
    ? "Resume spotlight rotation"
    : "Pause spotlight rotation";

  return (
    <section
      className="spotlight"
      role="region"
      aria-roledescription="carousel"
      aria-label="Popular anime"
    >
      <img
        key={`background-${current.id}`}
        className="spotlight-background"
        src={current.background_image || current.poster}
        alt=""
      />
      <div className="spotlight-shade" />

      <div
        key={`content-${current.id}`}
        className="spotlight-content"
        role="group"
        aria-roledescription="slide"
        aria-label={`${current.title}, spotlight ${activeIndex + 1} of ${animeList.length}`}
      >
        <p className="spotlight-rank">
          <Sparkles
            fill="currentColor"
            className="sparkle"
            size={18}
            strokeWidth={2.5}
            aria-hidden="true"
          />
          <span>Spotlight</span>
          <span aria-hidden="true">—</span>
          <span className="spotlight-count">
            {String(activeIndex + 1).padStart(2, "0")}/
            {String(animeList.length).padStart(2, "0")}
          </span>
        </p>
        <h1>{current.title}</h1>
        <div className="spotlight-meta">
          <span>
            <Star
              fill=""
              className="spotlight-score-star"
              size={15}
              aria-hidden="true"
            />
            {current.score}
          </span>
          {current.duration != null && current.duration !== "" && (
            <span className="spotlight-duration">{current.duration} min</span>
          )}
          {current.is_sub != null && (
            <span className="spotlight-subs">Subs: {current.is_sub}</span>
          )}
          {current.is_dub != null && (
            <span className="spotlight-dubs">Dubs: {current.is_dub}</span>
          )}
          {current.rating && (
            <span className="spotlight-rating">{current.rating}</span>
          )}
        </div>
        {current.description && (
          <p className="spotlight-description">
            {toPlainText(current.description)}
          </p>
        )}
        <div className="spotlight-buttons">
          <Link
            className="spotlight-watch-btn"
            to={`${animeUrl}/episodes`}
            aria-label={`View ${current.title}`}
          >
            <Play size={22} fill="current" aria-hidden="true" />
            Watch Now
          </Link>
          <Link
            className="spotlight-detail-btn"
            to={animeUrl}
            aria-label={`View ${current.title}`}
          >
            <Info size={22} aria-hidden="true" />
            Details
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="bookmark-btn"
            onClick={saveCurrentAnime}
            aria-label={`Save ${current.title} to Wishlist `}
            aria-pressed={isWishlisted}
            title={isWishlisted ? "saved to wishlist" : "save to wishlist"}
          >
            <Bookmark
              size={22}
              fill={isWishlisted ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {animeList.length > 1 && (
        <div
          className="spotlight-controls"
          role="group"
          aria-label="Spotlight controls"
        >
          <button
            type="button"
            onClick={() => setIsPaused((paused) => !paused)}
            aria-label={rotationLabel}
            title={rotationLabel}
          >
            {isPaused ? (
              <Play size={18} aria-hidden="true" />
            ) : (
              <Pause size={18} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={nextAnime}
            aria-label="Next spotlight"
            title="Next spotlight"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={previousAnime}
            aria-label="Previous spotlight"
            title="Previous spotlight"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
