import { Link, useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import { useShelf, remember, type Shelf } from "../services/localstorage";
import { State } from "../components/shared/Elements";
import Seo from "../components/shared/Seo";
import AnimeCard from "../components/shared/AnimeCard";
const tabs = {
  watchlist: "Watchlist",
  watching: "Continue watching",
  history: "Recently viewed",
};
export default function Library() {
  const [params] = useSearchParams();
  const tab = params.get("tab");
  const active = tab === "watching" || tab === "history" ? tab : "watchlist";
  const key: Shelf = active === "history" ? "recentlyViewed" : active;
  const items = useShelf(key);
  return (
    <div className="wrap page">
      <Seo
        name={"My library · " + tabs[active]}
        description="Your saved anime, recent titles and last opened episodes on this device."
        hidden
      />
      <p className="eyebrow">On this device</p>
      <h1>My library</h1>
      <div className="tabs">
        {Object.entries(tabs).map(([k, label]) => (
          <Link
            key={k}
            to={"/library?tab=" + k}
            aria-current={k === active ? "page" : undefined}
          >
            {label}
          </Link>
        ))}
      </div>
      {items.length ? (
        <div className="grid">
          {items.map((a) => (
            <div key={a.slug}>
              <AnimeCard anime={a} />
              {active !== "watchlist" && (
                <button className="view" onClick={() => remember(key, a, true)}>
                  <X size={14} />
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <State
          message={
            active === "watchlist"
              ? "Save a title with the bookmark button to find it here."
              : active === "watching"
                ? "Open an episode to pick it up here later."
                : "Your recently viewed titles will appear here."
          }
        >
          <Link to="/browse" className="primary">
            Browse anime
          </Link>
        </State>
      )}
    </div>
  );
}
