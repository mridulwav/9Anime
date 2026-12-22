import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Play,
  Pause,
  Info,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import type { Anime } from "../../types/anime";
import { useShelf } from "../../services/localstorage";
import { Artwork, Save, Meta } from "../shared/Elements";
import plain, { title } from "../../services/htmlparser";

export default function Spotlight({ items }: { items: Anime[] }) {
  const [index, pick] = useState(0);
  const [paused, pause] = useState(false);
  const [hover, hold] = useState(false);
  const touch = useRef(0);
  const slides = [
    ...items.filter((a) => a.background_image),
    ...items.filter((a) => !a.background_image),
  ].slice(0, 5);
  const current = index % slides.length;
  const anime = slides[current];
  const history = useShelf("watching").find((a) => a.slug === anime.slug);
  const length = slides.length;
  useEffect(() => {
    if (
      length < 2 ||
      paused ||
      hover ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const interval = setInterval(() => {
      if (!document.hidden) pick((i) => (i + 1) % length);
    }, 10000);
    return () => clearInterval(interval);
  }, [length, paused, hover]);
  function choose(i: number) {
    pick((i + length) % length);
    pause(true);
  }
  const name = title(anime.title);
  const link = "/anime/" + anime.slug;
  const playable = anime.episode_count !== 0;
  return (
    <section
      className="hero"
      aria-label="Featured anime"
      aria-roledescription="carousel"
      onMouseEnter={() => hold(true)}
      onMouseLeave={() => hold(false)}
      onFocus={() => hold(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) hold(false);
      }}
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const delta = touch.current - e.changedTouches[0].clientX;
        if (Math.abs(delta) > 65) choose(current + Math.sign(delta));
      }}
    >
      <Artwork
        key={anime.slug}
        className={"backdrop" + (!anime.background_image ? " portrait" : "")}
        src={anime.background_image || anime.poster}
        fallback={anime.poster}
        priority
      />
      <div className="wrap scene">
        <div className="caption" key={anime.id}>
          <div className="kicker">
            <Sparkles size={17} fill="currentColor" /> Spotlight <i />{" "}
            <span>
              0{current + 1} / 0{length}
            </span>
          </div>
          <h1
            className={
              name.length > 38 ? "long" : name.length > 17 ? "medium" : ""
            }
          >
            <Link to={link}>{name}</Link>
          </h1>
          <Meta anime={anime} />
          <p>{plain(anime.description || "") || anime.genres?.join(" · ")}</p>
          <div className="actions">
            {playable && (
              <Link
                className="primary"
                to={
                  link +
                  "/episodes" +
                  (history ? "/" + history.episodeId : "?play=1")
                }
              >
                <Play size={19} fill="currentColor" />
                {history ? "Resume" : "Watch now"}
              </Link>
            )}
            <Link className={playable ? "secondary" : "primary"} to={link}>
              <Info size={20} />
              Details
            </Link>
            <Save anime={anime} />
          </div>
        </div>
        {length > 1 && (
          <div className="slides">
            <button
              className="icon"
              aria-label="Previous spotlight"
              onClick={() => choose(current - 1)}
            >
              <ChevronLeft />
            </button>
            {slides.map((a, i) => (
              <button
                key={a.id}
                className="slide"
                aria-label={"Spotlight " + title(a.title)}
                aria-pressed={i === current}
                onClick={() => choose(i)}
              >
                <Artwork src={a.poster} fallback={a.background_image} />
              </button>
            ))}
            <button
              className="icon"
              aria-label="Next spotlight"
              onClick={() => choose(current + 1)}
            >
              <ChevronRight />
            </button>
            <button
              className="icon pause"
              aria-label={paused ? "Play spotlight" : "Pause spotlight"}
              onClick={() => {
                hold(false);
                pause(!paused);
              }}
            >
              {paused ? (
                <Play size={14} fill="currentColor" />
              ) : (
                <Pause size={14} fill="currentColor" />
              )}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
