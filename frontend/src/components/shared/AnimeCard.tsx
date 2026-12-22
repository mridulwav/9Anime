import { Link } from "react-router-dom";
import { Captions, Mic, Play, Star } from "lucide-react";
import { Artwork, Save } from "./Elements";
import type { Entry } from "../../services/localstorage";
import { title } from "../../services/htmlparser";
import { getBadges } from "../../utils/animebadges";

export default function AnimeCard({
  anime,
  rank,
}: {
  anime: Entry;
  rank?: number;
}) {
  const { scoreText, subCount, dubCount } = getBadges(anime);
  const name = title(anime.title);
  const year = anime.aired_on?.match(/\b(19|20)\d{2}\b/)?.[0];
  const meta =
    [anime.type, year].filter(Boolean).join(" · ") ||
    anime.genres?.slice(0, 2).join(" · ") ||
    anime.status;
  return (
    <article className="card">
      <Link
        to={
          "/anime/" +
          anime.slug +
          (anime.episodeId ? "/episodes/" + anime.episodeId : "")
        }
        title={name}
      >
        <div className="cover">
          <Artwork
            src={anime.poster}
            fallback={anime.background_image}
            alt={name + " poster"}
          />
          <div className="count">
            {subCount && (
              <span>
                <Captions size={14} />
                {subCount}
              </span>
            )}
            {dubCount && (
              <span>
                <Mic size={12} />
                {dubCount}
              </span>
            )}
          </div>
          {rank && (
            <strong className="rank">{String(rank).padStart(2, "0")}</strong>
          )}
          {anime.episodeId && (
            <span className="resume">
              <Play size={12} fill="currentColor" /> Episode{" "}
              {anime.episodeNumber}
            </span>
          )}
          <span className="play-icon">
            <Play fill="currentColor" />
          </span>
        </div>
        <h3>{name}</h3>
        <div className="card-info">
          {scoreText && (
            <span className="gold">
              <Star size={13} fill="currentColor" />
              {scoreText}
            </span>
          )}
          <span>{meta}</span>
        </div>
      </Link>
      <Save anime={anime} />
    </article>
  );
}
