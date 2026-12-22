import { useEffect, useState } from "react";
import { useApi } from "../services/ApiClient";
import { remember, useLocal, setLocalData } from "../services/localstorage";
import { Loading, State } from "../components/shared/Elements";
import type { Anime } from "../types/anime";
import type { Episodes, EpisodeSourceResponse } from "../types/episodes";

function playable(url: string | null) {
  try {
    return !!url && new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}
export default function WatchPage({
  anime,
  episode,
}: {
  anime: Anime;
  episode: Episodes;
}) {
  const query = useApi<EpisodeSourceResponse>("episodes/" + episode.id);
  const preference = useLocal("language", "sub");
  const [server, choose] = useState(0);
  const sources = (query.data?.data || [])
    .flatMap((s) => [
      { language: "sub", url: s.sub_url, name: s.source_name },
      { language: "dub", url: s.dub_url, name: s.source_name },
    ])
    .filter((item) => playable(item.url));
  const languages = [...new Set(sources.map((s) => s.language))];
  const current = languages.includes(preference) ? preference : languages[0];
  const available = sources.filter((s) => s.language === current);
  const url = available[server]?.url || available[0]?.url;
  useEffect(() => {
    if (url)
      remember("watching", {
        ...anime,
        episodeId: episode.id,
        episodeNumber: episode.episode_number,
      });
  }, [anime, episode, url]);
  return (
    <>
      <div className="screen">
        {query.isPending ? (
          <Loading />
        ) : query.isError ? (
          <State message="Couldn’t load the player." retry={query.refetch} />
        ) : url ? (
          <iframe
            title={anime.title + " episode " + episode.episode_number}
            src={url}
            allow="autoplay; fullscreen; picture-in-picture"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <State
            message="No stream is available for this episode."
            retry={query.refetch}
          />
        )}
      </div>
      {!!languages.length && (
        <div className="chips languages">
          {languages.map((l) => (
            <button
              key={l}
              className="chip"
              aria-pressed={l === current}
              onClick={() => {
                setLocalData("language", l);
                choose(0);
              }}
            >
              {l === "sub" ? "Subbed" : "Dubbed"}
            </button>
          ))}
          {available.length > 1 && (
            <select
              aria-label="Server"
              value={server}
              onChange={(e) => choose(+e.target.value)}
            >
              {available.map((s, i) => (
                <option key={i} value={i}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
    </>
  );
}
