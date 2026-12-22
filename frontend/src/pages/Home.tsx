import { Link } from "react-router-dom";
import {
  Flame,
  Clock3,
  Trophy,
  History,
  PlayCircle,
  Compass,
  Clapperboard,
} from "lucide-react";
import { useApi, useFeed, feeds } from "../services/ApiClient";
import { useShelf } from "../services/localstorage";
import { title } from "../services/htmlparser";
import { getBadges } from "../utils/animebadges";
import {
  Artwork,
  Rail,
  Section,
  State,
  Loading,
} from "../components/shared/Elements";
import AnimeCard from "../components/shared/AnimeCard";
import Spotlight from "../components/home/Spotlight";
import Seo from "../components/shared/Seo";

export default function Home() {
  const trending = useFeed(feeds.trending);
  const recent = useFeed(feeds.recent);
  const rated = useFeed(feeds.rated);
  const genres = useApi<{ data: { genre: string }[] }>(feeds.genres);
  const history = useShelf("recentlyViewed");
  const watching = useShelf("watching");
  const similar = useApi<{ data: import("../types/anime").Anime[] }>(
    "recommendations/" +
      encodeURIComponent(watching[0]?.slug || "") +
      "?limit=12",
    !!watching[0],
  );
  const picks = trending.data?.data.length
    ? trending.data.data
    : recent.data?.data;
  const hot = trending.data?.data;
  const latest = recent.data?.data;
  const top = rated.data?.data;
  const all = useFeed("catalog?sort=title&limit=18");
  return (
    <>
      <Seo
        name="Discover anime, trending series and movies"
        description="Explore trending anime, recently added series and top-rated movies on 9Anime. Browse by genre, find subbed and dubbed episodes, and save a watchlist."
        image={picks?.[0]?.background_image}
        schema={{ "@type": "CollectionPage" }}
      />
      {picks?.length ? (
        <Spotlight items={picks} />
      ) : trending.isPending || recent.isPending ? (
        <div
          className="hero skeleton"
          role="status"
          aria-label="Loading spotlight"
        />
      ) : (
        <State
          message="The spotlight is taking a break."
          retry={() => {
            trending.refetch();
            recent.refetch();
          }}
        />
      )}
      <div className="wrap home">
        {hot?.length ? (
          <Rail heading="Trending now" icon={<Flame fill="currentColor" />}>
            {hot.map((a, i) => (
              <AnimeCard key={a.id} anime={a} rank={i + 1} />
            ))}
          </Rail>
        ) : trending.isPending ? (
          <Loading cards />
        ) : null}
        {!!watching.length && (
          <Rail
            heading="Continue watching"
            icon={<PlayCircle />}
            href="/library?tab=watching"
          >
            {watching.map((a) => (
              <AnimeCard key={a.slug} anime={a} />
            ))}
          </Rail>
        )}
        <div className={"split" + (!top?.length ? " single" : "")}>
          <Section heading="Recently added" icon={<Clock3 />} href="/browse">
            {latest?.length ? (
              <div className="grid">
                {latest.slice(0, 12).map((a) => (
                  <AnimeCard key={a.id} anime={a} />
                ))}
              </div>
            ) : recent.isPending ? (
              <Loading cards />
            ) : (
              <State
                message="No recent titles available."
                retry={recent.refetch}
              />
            )}
          </Section>
          {!!top?.length && (
            <Section
              heading="Top rated"
              icon={<Trophy />}
              href="/browse?sort=score"
            >
              <div className="chart">
                {top.map((a, i) => (
                  <Link className="mini" to={"/anime/" + a.slug} key={a.id}>
                    <span className="position">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <Artwork src={a.poster} />
                    <div>
                      <b>{title(a.title)}</b>
                      <small>
                        {a.genres?.slice(0, 2).join(" · ") || a.type}
                      </small>
                    </div>
                    <strong className="gold">{getBadges(a).scoreText}</strong>
                  </Link>
                ))}
              </div>
            </Section>
          )}
        </div>
        {!!similar.data?.data.length && watching[0] && (
          <Rail
            heading={"Because you watched " + title(watching[0].title)}
            icon={<PlayCircle />}
          >
            {similar.data.data.map((a) => (
              <AnimeCard anime={a} key={a.id} />
            ))}
          </Rail>
        )}
        {!!genres.data?.data.length && (
          <Section heading="Explore genres" icon={<Compass />} href="/browse">
            <div className="chips">
              {genres.data.data
                .filter(
                  (g) => !["unknown", "Erotica", "Hentai"].includes(g.genre),
                )
                .slice(0, 20)
                .map((g) => (
                  <Link
                    className="chip"
                    key={g.genre}
                    to={"/genre/" + encodeURIComponent(g.genre)}
                  >
                    {g.genre}
                  </Link>
                ))}
            </div>
          </Section>
        )}
        {!!all.data?.data.length && (
          <Rail
            heading="Anime A–Z"
            icon={<Clapperboard />}
            href="/browse?sort=title"
          >
            {all.data.data.map((a) => (
              <AnimeCard key={a.id} anime={a} />
            ))}
          </Rail>
        )}
        {!!history.length && (
          <Rail
            heading="Recently viewed"
            icon={<History />}
            href="/library?tab=history"
          >
            {history.map((a) => (
              <AnimeCard key={a.slug} anime={a} />
            ))}
          </Rail>
        )}
      </div>
    </>
  );
}
