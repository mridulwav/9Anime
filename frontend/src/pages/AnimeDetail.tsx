import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Play, Star, Sparkles, ChevronRight } from "lucide-react";
import { useAnime, useFeed, post } from "../services/ApiClient";
import { getAnonymousUser } from "../services/anonymousUser";
import {
  remember,
  useShelf,
  useLocal,
  setLocalData,
} from "../services/localstorage";
import plain, { title } from "../services/htmlparser";
import type { Anime } from "../types/anime";
import {
  Meta,
  Save,
  Loading,
  State,
  Artwork,
  Rail,
} from "../components/shared/Elements";
import AnimeCard from "../components/shared/AnimeCard";
import Seo from "../components/shared/Seo";

function Rating({ anime }: { anime: Anime }) {
  const key = "rating:" + anime.slug;
  const saved = useLocal<number | null>(key, null);
  const [open, toggle] = useState(false);
  const rating = useMutation({
    mutationFn: (value: number) =>
      post("anime/" + anime.id + "/rating", {
        userid: getAnonymousUser().id,
        rating: value,
      }),
    onSuccess: (_, value) => {
      setLocalData(key, value);
      toggle(false);
    },
  });
  if (saved)
    return (
      <p className="gold">
        <Star fill="currentColor" size={17} /> Your rating · {saved}/10
      </p>
    );
  return (
    <>
      <button
        className="secondary"
        aria-expanded={open}
        onClick={() => toggle(!open)}
      >
        <Star size={18} /> Rate
      </button>
      {open && (
        <div className="chips wide">
          {Array.from({ length: 10 }, (_, i) => (
            <button
              key={i}
              className="chip"
              disabled={rating.isPending}
              aria-label={"Rate " + (i + 1) + " out of 10"}
              onClick={() => rating.mutate(i + 1)}
            >
              {i + 1}
            </button>
          ))}
          {rating.isError && (
            <p role="alert">Couldn’t save this rating. Try again.</p>
          )}
        </div>
      )}
    </>
  );
}

export default function AnimeDetail() {
  const { slug = "" } = useParams();
  const detail = useAnime(slug);
  const anime = detail.data?.data;
  const rec = useFeed(
    "recommendations/" + encodeURIComponent(slug) + "?limit=12",
  );
  const last = useShelf("watching").find((a) => a.slug === slug);
  useEffect(() => {
    if (anime) remember("recentlyViewed", anime);
  }, [anime]);
  if (!anime)
    return (
      <>
        <Seo
          name={
            detail.isPending ? slug.replaceAll("-", " ") : "Title unavailable"
          }
          description="Find series information, episode lists and similar anime."
          hidden={!detail.isPending}
        />
        {detail.isPending ? (
          <Loading />
        ) : (
          <State
            message="This title couldn’t be loaded."
            retry={detail.refetch}
          >
            <Link to="/browse">Browse anime</Link>
          </State>
        )}
      </>
    );
  const name = title(anime.title);
  const description =
    plain(anime.description || "") ||
    "Explore " + name + ", episode availability, studios and similar anime.";
  const movie = anime.type?.toLowerCase() === "movie";
  const episodes = "/anime/" + slug + "/episodes";
  return (
    <>
      <Seo
        name={
          name + " – " + (movie ? "Movie details" : "Episodes and synopsis")
        }
        description={description}
        image={anime.background_image || anime.poster}
        schema={{
          "@type": movie
            ? "Movie"
            : anime.type === "TV"
              ? "TVSeries"
              : "CreativeWork",
          name,
          genre: anime.genres || [],
          productionCompany: anime.studios?.map((name) => ({
            "@type": "Organization",
            name,
          })),
          numberOfEpisodes:
            (anime.type === "TV" && anime.episode_count) || undefined,
        }}
      />
      <section className="detail">
        <Artwork
          className="backdrop"
          src={anime.background_image || anime.poster}
          priority
        />
        <div className="wrap detail-inner">
          <Artwork
            className="poster"
            src={anime.poster}
            fallback={anime.background_image}
            alt={name + " poster"}
            priority
          />
          <div>
            <div className="eyebrow">
              {anime.status || "Anime details"}{" "}
              {anime.episode_count
                ? " · " + anime.episode_count + " episodes"
                : ""}
            </div>
            <h1>{name}</h1>
            <Meta anime={anime} />
            <div className="actions">
              {anime.episode_count !== 0 ? (
                <Link
                  className="primary"
                  to={episodes + (last ? "/" + last.episodeId : "?play=1")}
                >
                  <Play size={18} fill="currentColor" />
                  {last ? "Resume EP " + last.episodeNumber : "Watch now"}
                </Link>
              ) : (
                <span className="muted">Episodes coming soon</span>
              )}
              <Save anime={anime} full />
              <Rating key={slug} anime={anime} />
            </div>
            <p className="synopsis">{description}</p>
            <div className="chips">
              {anime.genres?.map((g) => (
                <Link
                  className="chip"
                  key={g}
                  to={"/genre/" + encodeURIComponent(g)}
                >
                  {g}
                </Link>
              ))}
            </div>
            <div className="credits">
              {anime.studios?.map((s) => (
                <Link key={s} to={"/studio/" + encodeURIComponent(s)}>
                  {s}
                  <ChevronRight size={15} />
                </Link>
              ))}
              {anime.aired_on && <span>{anime.aired_on}</span>}
            </div>
          </div>
        </div>
      </section>
      <div className="wrap">
        {rec.isPending ? (
          <Loading />
        ) : rec.data?.data.length ? (
          <Rail icon={<Sparkles />} heading="More like this">
            {rec.data.data.map((a) => (
              <AnimeCard key={a.id} anime={a} />
            ))}
          </Rail>
        ) : rec.isError ? (
          <State message="Couldn’t load recommendations." retry={rec.refetch} />
        ) : (
          <Link className="secondary" to="/browse">
            Discover more anime
          </Link>
        )}
      </div>
    </>
  );
}
