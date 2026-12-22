import { Link, useParams, useSearchParams } from "react-router-dom";
import { useInfiniteQuery } from "@tanstack/react-query";
import { SlidersHorizontal, X, Search } from "lucide-react";
import { useApi, request, feeds } from "../services/ApiClient";
import type { Page, Anime } from "../types/anime";
import { Loading, State } from "../components/shared/Elements";
import AnimeCard from "../components/shared/AnimeCard";
import Seo from "../components/shared/Seo";

export default function Browse() {
  const { genre, studio } = useParams();
  const [params, set] = useSearchParams();
  const q = params.get("q")?.trim() || "";
  const sort = params.get("sort") || (q ? "score" : "recent");
  const genres = useApi<{ data: { genre: string }[] }>(feeds.genres);
  const filters = new URLSearchParams({ sort, limit: "24" });
  if (genre) filters.set("genre", genre);
  if (studio) filters.set("studio", studio);
  if (q) filters.set("q", q);
  for (const key of ["audio", "type"])
    if (params.get(key)) filters.set(key, params.get(key)!);
  const path = "catalog?" + filters;
  const query = useInfiniteQuery({
    queryKey: [path],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      request<Page<Anime>>(path + "&offset=" + pageParam, { signal }),
    getNextPageParam: (last, _, offset) =>
      last.pagination.hasMore ? offset + last.data.length : undefined,
  });
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    set(next);
  }
  const rows = query.data?.pages.flatMap((page) => page.data);
  const heading = studio
    ? "Anime by " + studio
    : genre
      ? genre + " anime"
      : q
        ? "Results for “" + q + "”"
        : "Browse anime";
  const sample = rows
    ?.slice(0, 3)
    .map((a) => a.title)
    .join(", ");
  const description =
    (genre
      ? "Discover " + genre + " anime"
      : studio
        ? "Explore anime produced by " + studio
        : "Browse the 9Anime catalog by genre, score, release format and audio") +
    (sample ? ", including " + sample : "") +
    ".";
  return (
    <div className="wrap page">
      <Seo
        name={heading}
        description={description}
        image={rows?.[0]?.background_image}
        hidden={!!params.size || (!rows?.length && !query.isPending)}
        schema={{ "@type": "CollectionPage" }}
      />
      <p className="eyebrow">Discover</p>
      <h1>{heading}</h1>
      <div className="filters">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update("q", String(new FormData(e.currentTarget).get("q")).trim());
          }}
        >
          <Search size={18} />
          <input
            key={q}
            name="q"
            aria-label="Filter by title"
            placeholder="Search titles"
            defaultValue={q}
            minLength={2}
            maxLength={100}
          />
        </form>
        <SlidersHorizontal size={18} />
        <select
          aria-label="Sort titles"
          value={sort}
          onChange={(e) => update("sort", e.target.value)}
        >
          <option value="recent">Newest added</option>
          <option value="score">Top rated</option>
          <option value="title">Title A–Z</option>
        </select>
        <select
          aria-label="Format"
          value={params.get("type") || ""}
          onChange={(e) => update("type", e.target.value)}
        >
          <option value="">All formats</option>
          {["TV", "Movie", "OVA", "ONA", "Special"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select
          aria-label="Audio"
          value={params.get("audio") || ""}
          onChange={(e) => update("audio", e.target.value)}
        >
          <option value="">All audio</option>
          <option value="sub">Subbed</option>
          <option value="dub">Dubbed</option>
        </select>
        {(params.size > 0 || genre || studio) && (
          <Link className="view" to="/browse">
            <X size={16} />
            Reset
          </Link>
        )}
      </div>
      {!studio && (
        <details className="genre-picker" open={!!genre}>
          <summary>Genres {genre && " · " + genre}</summary>
          <div className="chips">
            {genres.data?.data
              .filter((g) => g.genre !== "unknown")
              .map((g) => (
                <Link
                  key={g.genre}
                  className="chip"
                  aria-current={genre === g.genre ? "page" : undefined}
                  to={
                    (genre === g.genre
                      ? "/browse"
                      : "/genre/" + encodeURIComponent(g.genre)) +
                    (params.size ? "?" + params : "")
                  }
                >
                  {g.genre}
                </Link>
              ))}
          </div>
          {genres.isError && (
            <State message="Couldn’t load genres." retry={genres.refetch} />
          )}
        </details>
      )}
      {query.isPending ? (
        <Loading cards />
      ) : rows?.length ? (
        <div className="grid">
          {rows.map((a) => (
            <AnimeCard key={a.id} anime={a} />
          ))}
        </div>
      ) : query.isError ? (
        <State message="Couldn’t load the catalog." retry={query.refetch} />
      ) : (
        <State message="No matches for these filters.">
          <Link className="secondary" to="/browse">
            Clear filters
          </Link>
        </State>
      )}
      {query.hasNextPage && (
        <button
          className="secondary more"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
        >
          {query.isFetchingNextPage
            ? "Loading…"
            : query.isFetchNextPageError
              ? "Retry loading"
              : "Load more"}
        </button>
      )}
    </div>
  );
}
