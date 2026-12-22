import { useEffect, useState } from "react";
import { useParams, Link, Navigate, useSearchParams } from "react-router-dom";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Play, Search } from "lucide-react";
import { request, useAnime } from "../services/ApiClient";
import type { EpisodeResponse } from "../types/episodes";
import { title } from "../services/htmlparser";
import { Loading, State, Artwork } from "../components/shared/Elements";
import Seo from "../components/shared/Seo";
import WatchPage from "./WatchPage";

export default function EpisodePage() {
  const { slug = "", episodeId } = useParams();
  const [params] = useSearchParams();
  const [search, filter] = useState("");
  const detail = useAnime(slug);
  const anime = detail.data?.data;
  const limit = 100;
  const path = "/anime/" + encodeURIComponent(slug);
  const query = useInfiniteQuery({
    queryKey: ["episodes", slug],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) =>
      (
        await request<EpisodeResponse>(
          path.slice(1) + "/episodes?limit=" + limit + "&offset=" + pageParam,
          { signal },
        )
      ).data.episodes,
    getNextPageParam: (last, _, offset) =>
      last.length === limit ? offset + limit : undefined,
  });
  const episodes = query.data?.pages.flat() || [];
  const index = episodes.findIndex((e) => e.id === Number(episodeId));
  const episode = episodes[index];
  const allLoaded =
    !query.hasNextPage || anime?.episode_count === episodes.length;
  const q = search
    .trim()
    .toLowerCase()
    .replace(/^ep(?:isode)?\s*(?=\d)/, "");
  const valid = !episodeId || /^[1-9]\d{0,14}$/.test(episodeId);
  const nextNeeded =
    !!episodeId && valid && (!episode || index === episodes.length - 1);
  const results = episodes.filter(
    (e) =>
      !q ||
      (Number.isFinite(+q)
        ? +q === Number(e.episode_number)
        : e.title?.toLowerCase().includes(q)),
  );
  const searchMore =
    !!q && (Number.isFinite(+q) ? !results.length : q.length >= 2);
  const { fetchNextPage, isFetchingNextPage, isFetchNextPageError } = query;
  useEffect(() => {
    if (
      (nextNeeded || searchMore) &&
      !allLoaded &&
      !isFetchingNextPage &&
      !isFetchNextPageError
    )
      void fetchNextPage();
  }, [
    nextNeeded,
    searchMore,
    allLoaded,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  ]);
  useEffect(() => {
    const active = document.querySelector<HTMLElement>(
      ".episodes [aria-current]",
    );
    if (active?.parentElement)
      active.parentElement.scrollTop = active.offsetTop - 90;
  }, [episode]);
  const name = anime ? title(anime.title) : slug.replaceAll("-", " ");
  const heading = episode ? "Episode " + episode.episode_number : "Episodes";
  const href = (id: number) => path + "/episodes/" + id;
  if (!episodeId && params.get("play") === "1" && episodes[0])
    return <Navigate replace to={href(episodes[0].id)} />;
  return (
    <div className="wrap page">
      <Seo
        name={name + " – " + heading}
        description={
          "Choose an episode of " +
          name +
          " and switch between available subbed and dubbed streams."
        }
        image={anime?.background_image}
        hidden
      />
      <Link className="view" to={path}>
        <ChevronLeft size={16} /> Series details
      </Link>
      <h1 className="player-title">
        {name} <span> / {heading}</span>
      </h1>
      <div className="watch">
        <div>
          {detail.isError ? (
            <State message="Series unavailable." retry={detail.refetch} />
          ) : query.isError && !episodes.length ? (
            <State message="Couldn’t load episodes." retry={query.refetch} />
          ) : !anime || query.isPending ? (
            <Loading />
          ) : episode ? (
            <WatchPage key={episode.id} anime={anime} episode={episode} />
          ) : (
            <div className="screen start">
              <Artwork
                className="backdrop"
                src={anime.background_image || anime.poster}
              />
              {episodeId && (!valid || allLoaded) ? (
                <State message="This episode was not found." />
              ) : episodeId ? (
                isFetchNextPageError ? (
                  <State
                    message="Couldn’t load the episode."
                    retry={() => fetchNextPage()}
                  />
                ) : (
                  <Loading />
                )
              ) : episodes.length ? (
                <Link className="primary" to={href(episodes[0].id)}>
                  <Play fill="currentColor" size={18} />
                  Play episode {episodes[0].episode_number}
                </Link>
              ) : (
                <State message="No episodes available yet." />
              )}
            </div>
          )}
          {episode && (
            <div className="between">
              {episodes[index - 1] && (
                <Link className="secondary" to={href(episodes[index - 1].id)}>
                  <ChevronLeft size={16} />
                  Previous
                </Link>
              )}
              {episodes[index + 1] && (
                <Link className="primary" to={href(episodes[index + 1].id)}>
                  Next episode
                  <ChevronRight size={16} />
                </Link>
              )}
            </div>
          )}
        </div>
        <aside className="episode-box">
          <h2>
            Episodes <small>{anime?.episode_count}</small>
          </h2>
          <label className="find">
            <Search size={17} />
            <input
              aria-label="Search episodes"
              placeholder="Title or episode number"
              type="search"
              value={search}
              onChange={(e) => filter(e.target.value)}
            />
          </label>
          <div className="episodes">
            {results.map((e) => (
              <Link
                key={e.id}
                aria-current={episode?.id === e.id ? "page" : undefined}
                to={href(e.id)}
              >
                <strong>{e.episode_number}</strong>
                {title(e.title || "Episode " + e.episode_number)}
              </Link>
            ))}
            {!results.length && !query.isFetching && (
              <p className="muted">No matching episodes.</p>
            )}
            {!allLoaded && (
              <button
                className="secondary wide"
                disabled={isFetchingNextPage}
                onClick={() => fetchNextPage()}
              >
                {isFetchNextPageError ? "Retry" : "Load more"}
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
