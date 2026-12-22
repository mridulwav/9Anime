import { Link, useParams } from "react-router-dom";
import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { type Article, type Page } from "../types/anime";
import { request, useApi } from "../services/ApiClient";
import { Artwork, Loading, State } from "../components/shared/Elements";
import Seo from "../components/shared/Seo";
import plain, { title } from "../services/htmlparser";

export function Story() {
  const { id = "" } = useParams();
  const query = useApi<{ data: Article }>("news/" + encodeURIComponent(id));
  const story = query.data?.data;
  if (!story)
    return (
      <>
        <Seo name="Anime news" description="Read news on 9Anime." hidden />
        {query.isPending ? (
          <Loading />
        ) : (
          <State message="Article unavailable." retry={query.refetch} />
        )}
      </>
    );
  return (
    <article className="wrap page story">
      <Seo
        name={title(story.title)}
        article
        description={story.description || story.title}
        image={story.img_link}
        schema={{
          "@type": "Article",
          headline: title(story.title),
          author: story.author
            ? { "@type": "Person", name: story.author }
            : undefined,
        }}
      />
      <Link to="/news" className="view">
        <ArrowLeft size={17} />
        All news
      </Link>
      <h1>{title(story.title)}</h1>
      <p className="muted">
        {[story.tags?.name, story.author].filter(Boolean).join(" · ")}
      </p>
      {story.img_link && (
        <Artwork src={story.img_link} alt={title(story.title)} priority />
      )}
      <p className="synopsis">{plain(story.description || "")}</p>
    </article>
  );
}
export default function News() {
  const query = useInfiniteQuery({
    queryKey: ["news"],
    initialPageParam: 0,
    queryFn: ({ pageParam, signal }) =>
      request<Page<Article>>("news?limit=12&offset=" + pageParam, { signal }),
    getNextPageParam: (last, _, offset) =>
      last.pagination.hasMore ? offset + 12 : undefined,
  });
  const stories = query.data?.pages.flatMap((p) => p.data);
  return (
    <div className="wrap page">
      <Seo
        name="Anime news and announcements"
        description="Read updates about anime series, movies and studios from 9Anime."
        schema={{ "@type": "CollectionPage" }}
        hidden={!query.isPending && !stories?.length}
      />
      <p className="eyebrow">From the newsroom</p>
      <h1>Anime news</h1>
      {query.isPending ? (
        <Loading />
      ) : stories?.length ? (
        <div className="stories">
          {stories.map((s) => (
            <Link to={"/news/" + s.id} key={s.id}>
              <Artwork src={s.img_link} />
              <small>{s.tags?.name || s.author || "News"}</small>
              <h2>
                {title(s.title)} <ArrowUpRight size={19} />
              </h2>
              <p>{plain(s.description || "")}</p>
            </Link>
          ))}
        </div>
      ) : query.isError ? (
        <State message="Couldn’t load news." retry={query.refetch} />
      ) : (
        <State message="No articles have been published yet.">
          <Link className="secondary" to="/community">
            Visit the community
          </Link>
        </State>
      )}
      {query.hasNextPage && (
        <button
          className="secondary more"
          disabled={query.isFetchingNextPage}
          onClick={() => query.fetchNextPage()}
        >
          {query.isFetchNextPageError ? "Retry" : "Load more"}
        </button>
      )}
    </div>
  );
}
