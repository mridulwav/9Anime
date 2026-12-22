import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Bookmark,
  Search,
  Shuffle,
  Menu,
  ArrowRight,
  History,
  Keyboard,
  Palette,
} from "lucide-react";
import { request, useApi, feeds } from "../../services/ApiClient";
import { useLocal, setLocalData } from "../../services/localstorage";
import { getAnonymousUser } from "../../services/anonymousUser";
import { title } from "../../services/htmlparser";
import type { Anime } from "../../types/anime";
import { Artwork, Modal, State, Loading } from "./Elements";

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="9Anime home">
      <img src="/favicon.svg" alt="" width="36" height="40" />
      Anime
    </Link>
  );
}
const links = [
  ["/", "Home"],
  ["/browse", "Browse"],
  ["/community", "Community"],
  ["/news", "News"],
];
function Navigation() {
  return (
    <nav>
      {links.map(([href, text]) => (
        <NavLink key={href} to={href}>
          {text}
        </NavLink>
      ))}
    </nav>
  );
}
function Finder({ close }: { close: () => void }) {
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQ(text.trim()), 240);
    return () => clearTimeout(timer);
  }, [text]);
  const short = text.trim().length < 2;
  const query = useApi<{ data: Anime[] }>(
    short ? feeds.trending : "search?q=" + encodeURIComponent(q),
    short || q.length >= 2,
  );
  const results = query.data?.data.slice(0, 6);
  return (
    <Modal label="Search anime" onClose={close}>
      <form
        className="find"
        onSubmit={(e) => {
          e.preventDefault();
          if (!short) {
            navigate("/browse?q=" + encodeURIComponent(text.trim()));
            close();
          }
        }}
      >
        <Search />
        <input
          autoFocus
          type="search"
          maxLength={100}
          aria-label="Search anime"
          placeholder="Search anime…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </form>
      <p className="eyebrow">{short ? "Trending now" : "Quick results"}</p>
      {query.isPending || (!short && text.trim() !== q) ? (
        <Loading />
      ) : query.isError ? (
        <State message="Search is unavailable." retry={query.refetch} />
      ) : results?.length ? (
        results.map((a) => (
          <Link
            className="mini"
            key={a.id}
            to={"/anime/" + a.slug}
            onClick={close}
          >
            <Artwork src={a.poster} />
            <div>
              <b>{title(a.title)}</b>
              <small>{[a.type, a.status].filter(Boolean).join(" · ")}</small>
            </div>
            <ArrowRight size={17} />
          </Link>
        ))
      ) : (
        <State message="No matches. Try a shorter title." />
      )}
      {!short && (
        <Link
          className="secondary wide"
          to={"/browse?q=" + encodeURIComponent(text.trim())}
          onClick={close}
        >
          See all results <ArrowRight size={16} />
        </Link>
      )}
    </Modal>
  );
}

export default function Navbar() {
  const [panel, show] = useState("");
  const [pending, setPending] = useState(false);
  const [message, tell] = useState("");
  const navigate = useNavigate();
  const theme = useLocal<string>("palette", "sunset");
  const visitor = useLocal<{ username: string } | null>("anime_visitor", null);
  useEffect(() => {
    getAnonymousUser();
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    let keys = "";
    function handle(e: KeyboardEvent) {
      if (
        (e.target as HTMLElement).matches(
          "input,textarea,select,[contenteditable]",
        ) ||
        e.altKey
      )
        return;
      if (
        e.key === "/" ||
        ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")
      ) {
        e.preventDefault();
        show("search");
      }
      if (e.key === "?") show("profile");
      keys = (keys + e.key.toLowerCase()).slice(-10);
      if (keys.endsWith("crt")) {
        document.documentElement.classList.toggle("crt");
        tell(
          document.documentElement.classList.contains("crt")
            ? "CRT mode · 4:3 memories"
            : "CRT mode off",
        );
      }
      if (keys.endsWith("neon")) {
        setLocalData("palette", "neon");
        tell("Secret palette unlocked  ✦  Neon Tokyo");
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => tell(""), 3500);
      return () => clearTimeout(t);
    }
  }, [message]);
  async function random() {
    setPending(true);
    try {
      const data = await request<Anime[]>("home/random-anime");
      if (!data[0]?.slug) throw Error();
      navigate("/anime/" + data[0].slug);
    } catch {
      tell("Couldn’t pick a title. Try again in a moment.");
    } finally {
      setPending(false);
    }
  }
  const close = () => show("");
  return (
    <>
      <header className="header">
        <div className="wrap bar">
          <button
            className="icon menu"
            aria-label="Open menu"
            onClick={() => show("nav")}
          >
            <Menu />
          </button>
          <Logo />
          <Navigation />
          <button
            className="search-trigger"
            aria-label="Search anime"
            onClick={() => show("search")}
          >
            <Search size={19} />
            <span>Search anime…</span>
            <kbd>/</kbd>
          </button>
          <button
            className="icon"
            aria-label="Random anime"
            title="Surprise me"
            disabled={pending}
            onClick={random}
          >
            <Shuffle size={21} />
          </button>
          <NavLink
            className="icon library-link"
            to="/library"
            aria-label="My library"
            title="My library"
          >
            <Bookmark size={22} />
          </NavLink>
          <button
            className="avatar"
            aria-label="Profile and settings"
            onClick={() => show("profile")}
          >
            <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
              <circle fill="currentColor" cx="20" cy="20" r="20" />
              <path
                fill="#1c1820"
                d="M6 22 9 8l8 6a20 20 0 0 1 7 0l7-6 3 14q2 11-14 11T6 22"
              />
              <path
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                d="m13 21 1 3m13-3-1 3"
              />
              <path
                stroke="white"
                strokeLinecap="round"
                strokeWidth="1.4"
                d="M17 26q1 2 3 0 2 2 3 0"
              />
            </svg>
          </button>
        </div>
      </header>
      {panel === "nav" && (
        <Modal label="Navigation" onClose={close}>
          <Logo />
          <Navigation />
          <Link className="secondary" to="/library">
            <Bookmark /> My library
          </Link>
        </Modal>
      )}
      {panel === "search" && <Finder close={close} />}
      {panel === "profile" && (
        <Modal label="Profile settings" onClose={close}>
          <p className="eyebrow">Guest profile</p>
          <h2>{visitor?.username}</h2>
          <p className="muted">
            Your library and preferences stay on this device.
          </p>
          <div className="actions">
            <Link className="secondary" to="/library">
              <Bookmark size={18} /> Watchlist
            </Link>
            <Link className="secondary" to="/library?tab=history">
              <History size={18} /> History
            </Link>
          </div>
          <h3>
            <Palette size={17} /> Color theme
          </h3>
          <div className="chips">
            {[
              "sunset",
              "gruvbox",
              "lilac",
              ...(theme === "neon" ? ["neon"] : []),
            ].map((t) => (
              <button
                className="chip"
                key={t}
                onClick={() => setLocalData("palette", t)}
                aria-pressed={theme === t}
              >
                {t}
              </button>
            ))}
          </div>
          <h3>
            <Keyboard size={17} /> Shortcuts
          </h3>
          <p className="muted">
            Press / to search, ? for settings or Esc to close. A four-letter
            word for glowing city lights unlocks a secret theme.
          </p>
        </Modal>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  );
}
