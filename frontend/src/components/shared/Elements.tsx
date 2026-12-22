import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Star,
  X,
  Clapperboard,
  Captions,
  Mic,
} from "lucide-react";
import { useShelf, remember } from "../../services/localstorage";
import { getBadges } from "../../utils/animebadges";
import type { Anime } from "../../types/anime";
import { title } from "../../services/htmlparser";

export function Modal({
  label,
  onClose,
  children,
}: {
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-body">
        <button className="icon close" onClick={onClose} aria-label="Close">
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function State({
  message,
  retry,
  children,
}: {
  message: string;
  retry?: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="state" role="status">
      <Clapperboard size={32} />
      <p>{message}</p>
      {retry && (
        <button className="secondary" onClick={retry}>
          <RefreshCw size={16} />
          Try again
        </button>
      )}
      {children}
    </div>
  );
}
export function Loading({ cards = false }: { cards?: boolean }) {
  return cards ? (
    <div className="grid" role="status" aria-label="Loading titles">
      {Array.from({ length: 6 }, (_, i) => (
        <div className="skeleton cover" key={i} />
      ))}
    </div>
  ) : (
    <div role="status" aria-label="Loading" className="loading">
      <span />
    </div>
  );
}

export function Artwork({
  src,
  fallback,
  alt = "",
  priority = false,
  className = "",
}: {
  src?: string | null;
  fallback?: string | null;
  alt?: string;
  priority?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const url = [src, fallback].find(
    (s) => s && /^https?:\/\//.test(s) && !failed.includes(s),
  );
  return url ? (
    <img
      className={className}
      alt={alt}
      src={url}
      onError={() => setFailed([...failed, url])}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
    />
  ) : (
    <span
      className={"missing " + className}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
    >
      <Clapperboard size={36} />
    </span>
  );
}
export function Save({
  anime,
  full = false,
}: {
  anime: Anime;
  full?: boolean;
}) {
  const saved = useShelf("watchlist").some((item) => item.slug === anime.slug);
  const label = saved ? "Remove from watchlist" : "Add to watchlist";
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <button
      className={(full ? "secondary" : "icon save") + (saved ? " saved" : "")}
      aria-label={label + " for " + title(anime.title)}
      title={label}
      aria-pressed={saved}
      onClick={() => remember("watchlist", anime, saved)}
    >
      <Icon size={full ? 20 : 17} />
      {full && (saved ? "Saved" : "Watchlist")}
    </button>
  );
}
export function Meta({ anime }: { anime: Anime }) {
  const b = getBadges(anime);
  const year = anime.aired_on?.match(/\b(19|20)\d{2}\b/)?.[0];
  return (
    <div className="meta">
      {b.scoreText && (
        <span className="gold">
          <Star size={16} fill="currentColor" />
          {b.scoreText}
        </span>
      )}
      {[year, anime.type, b.details].filter(Boolean).map((text) => (
        <span key={text}>{text}</span>
      ))}
      {b.subCount && (
        <span className="badge">
          <Captions size={16} /> {b.subCount}
        </span>
      )}
      {b.dubCount && (
        <span className="badge">
          <Mic size={14} /> {b.dubCount}
        </span>
      )}
    </div>
  );
}
export function Section({
  icon,
  heading,
  href,
  children,
  actions,
}: {
  icon?: ReactNode;
  heading: string;
  href?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="section">
      <div className="section-head">
        <h2>
          {icon}
          {heading}
        </h2>
        {href && (
          <Link className="view" to={href}>
            View all <ChevronRight size={15} />
          </Link>
        )}
        {actions}
      </div>
      {children}
    </section>
  );
}
export function Rail({
  heading,
  icon,
  children,
  href,
}: {
  heading: string;
  icon: ReactNode;
  children: ReactNode;
  href?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState([true, true]);
  useEffect(() => {
    const rail = ref.current!;
    function update() {
      setEnds([
        rail.scrollLeft < 2,
        rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2,
      ]);
    }
    const listener = new ResizeObserver(update);
    listener.observe(rail);
    rail.addEventListener("scroll", update);
    return () => {
      listener.disconnect();
      rail.removeEventListener("scroll", update);
    };
  }, [children]);
  function scroll(dir: number) {
    const rail = ref.current!;
    rail.scrollBy({
      left:
        dir * (rail.clientWidth + parseFloat(getComputedStyle(rail).columnGap)),
    });
  }
  return (
    <Section
      heading={heading}
      icon={icon}
      href={href}
      actions={
        !(ends[0] && ends[1]) && (
          <div className="rail-controls">
            <button
              className="icon"
              disabled={ends[0]}
              aria-label={"Previous " + heading}
              onClick={() => scroll(-1)}
            >
              <ChevronLeft size={19} />
            </button>
            <button
              className="icon"
              disabled={ends[1]}
              aria-label={"Next " + heading}
              onClick={() => scroll(1)}
            >
              <ChevronRight size={19} />
            </button>
          </div>
        )
      }
    >
      <div className="rail" ref={ref}>
        {children}
      </div>
    </Section>
  );
}
