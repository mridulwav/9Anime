import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getAnimeDetail } from "../services/detailservice";
import { Plus } from "lucide-react";
import { PlayCircleIcon } from "lucide-react";
import toPlainText from "../services/htmlparser";
import "./AnimeDetail.css";
import { useEffect } from "react";
import { setRecentlyViewed } from "../services/recentlyViewedService";
import { getRecommendation } from "../services/recommendation";
import AnimeCard from "../components/shared/AnimeCard";
import { getBadges } from "../utils/animebadges";
import { addToWishlist } from "../services/wishlist";

export default function AnimeDetail() {
  const { slug } = useParams<{ slug: string }>();

  const {
    data: recommendationAnime,
    isPending: recommendationsLoading,
    error: recommendationsError,
  } = useQuery({
    queryKey: ["recommendationanime", slug],
    queryFn: async () => {
      const response = await getRecommendation(slug!);
      return response.data;
    },
    enabled: Boolean(slug),
  });

  const {
    data: anime,
    isPending: animeLoading,
    error: animeError,
  } = useQuery({
    queryKey: ["anime", slug],
    queryFn: async () => {
      const response = await getAnimeDetail(slug!);
      return response.data;
    },
    enabled: Boolean(slug),
  });

  useEffect(() => {
    if (!anime) return;

    setRecentlyViewed({
      id: anime.id,
      title: anime.title,
      slug: anime.slug,
      poster: anime.poster,
    });
  }, [anime]);
  if (!slug) {
    return (
      <div className="anime-detail-state" role="alert">
        Invalid anime URL.
      </div>
    );
  }
  if (animeLoading) {
    return (
      <div className="anime-detail-state" role="status">
        <span className="anime-detail-spinner" aria-hidden="true" />
        Loading anime...
      </div>
    );
  }

  if (animeError) {
    return (
      <div className="anime-detail-state" role="alert">
        Failed to load anime: {animeError.message}
      </div>
    );
  }
  if (!anime) {
    return (
      <div className="anime-detail-state" role="status">
        Anime not found.
      </div>
    );
  }

  const { subCount, dubCount, scoreText, details } = getBadges(anime);

  return (
  <>
    <div className="anime-detail">
      <section className="anime-hero">
        {anime.background_image && (
          <img
            className="anime-hero-background"
            src={anime.background_image}
            alt=""
            fetchPriority="high"
          />
        )}
        <div className="anime-hero-overlay" aria-hidden="true" />
        <div className="anime-hero-content">
          <img
            className="anime-poster"
            src={anime.poster}
            alt={anime.title}
            fetchPriority="high"
          />
          <div className="anime-info">
            <p className="anime-eyebrow">Anime details</p>
            <h1>{anime.title}</h1>
            <div className="action-buttons">
              <Link
                className="watchnow-btn"
                to={`/anime/${anime.slug}/episodes`}
              >
                <PlayCircleIcon size={21} aria-hidden="true" />
                <span>Watch Now</span>
              </Link>
              <button
                className="wishlist-btn"
                type="button"
                onClick={() => addToWishlist(anime)}
              >
                <Plus size={21} aria-hidden="true" />
                <span>Add to Watchlist</span>
              </button>
            </div>
            <div className="anime-facts">
              <span className="anime-episode-badge">
                {anime.episode_count}{" "}
                {anime.episode_count === 1 ? "episode" : "episodes"}
              </span>
              {anime.aired_on && (
                <span className="anime-air-date">
                  <span className="anime-meta-label">Aired</span>
                  {anime.aired_on}
                </span>
              )}
              {scoreText && (
                <span className="anime-detail-badge anime-detail-score">
                  ★ {scoreText}
                </span>
              )}
              {subCount !== null && (
                <span className="anime-detail-badge">SUB {subCount}</span>
              )}
              {dubCount !== null && (
                <span className="anime-detail-badge anime-detail-lang--dub">
                  DUB {dubCount}
                </span>
              )}
              {details && (
                <span className="anime-detail-details">{details}</span>
              )}
            </div>
            {anime.description && (
              <p className="anime-description">
                {" "}
                {toPlainText(anime.description)}
              </p>
            )}
            {anime.genres.length > 0 && (
              <div className="anime-metadata">
                <h2>Genres</h2>
                <ul className="anime-tag-list">
                  {anime.genres.map((genre) => (
                    <li key={genre}>
                      <Link to={`/genre/${genre}`} className="genre-btn">
                        {genre}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {anime.studios.length > 0 && (
              <div className="anime-metadata anime-studios">
                <h2>Studios</h2>
                <ul className="anime-tag-list">
                  {anime.studios.map((studio) => (
                    <li key={studio}>
                      <Link to={`/studio/${studio}`} className="studio-btn">
                        {studio}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {!anime.description &&
              anime.genres.length === 0 &&
              anime.studios.length === 0 && (
                <p className="anime-description anime-description-empty">
                  More information about this series will be available soon.
                </p>
              )}


          </div>
        </div>
      </section>
    </div>

    {recommendationsLoading ? (
      <section
        className="recommendation-section"
        aria-busy="true"
        aria-label="Recommended anime"
      >
        <h2 className="recommendation-heading">Recommended for you</h2>
        <div className="anime-grid recommendation-grid" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="recommendation-skeleton-card" key={index}>
              <span className="recommendation-skeleton-poster" />
              <span className="recommendation-skeleton-title" />
              <span className="recommendation-skeleton-meta" />
            </div>
          ))}
        </div>
        <p className="recommendation-loading" role="status">
          Loading recommendations...
        </p>
      </section>
    ) : recommendationsError ? (
      <p className="recommendation-error" role="alert">
        Failed to load recommendations: {recommendationsError.message}
      </p>
    ) : Array.isArray(recommendationAnime) && recommendationAnime.length > 0 ? (
      <section className="recommendation-section">
        <h2 className="recommendation-heading">Recommended for you</h2>
        <div className="anime-grid recommendation-grid">
          {recommendationAnime.map((anime) => (
            <AnimeCard key={anime.id} {...anime} />
          ))}
        </div>
      </section>
    ) : null}
    </>
  );
}
