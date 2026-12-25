import { Link } from "react-router-dom";
import AnimeCard from "../components/shared/AnimeCard";
import "../components/home/AllAnime.css";
import { getWishlist } from "../services/wishlist";
import type genreAnime from "../types/genre";
import "./Wishlist.css";

export default function Wishlist() {
  const wishlist: genreAnime[] = getWishlist().map((anime) => ({
    id: anime.id,
    title: anime.title,
    slug: anime.slug,
    poster: anime.poster,
    description: anime.description,
    aired_on: anime.aired_on ?? "",
    status: anime.status ?? "",
    genre: anime.genres,
    genres: anime.genres,
    duration: anime.duration,
    is_sub: anime.is_sub,
    is_dub: anime.is_dub,
    rating: anime.rating,
    score: anime.score,
    episode_count: 0,
  }));

  return (
    <div className="anime-grid-wrapper">
      <h1 className="anime-heading">
        <span className="hashtags">##</span>
        Wishlist
      </h1>

      {wishlist.length === 0 ? (
        <p className="wishlist-empty">
          Your watchlist is empty. Save anime from their detail page to see them
          here. <Link to="/">Explore anime</Link>
        </p>
      ) : (
        <div className="anime-grid">
          {wishlist.map((anime) => (
            <AnimeCard key={anime.id} {...anime} />
          ))}
        </div>
      )}
    </div>
  );
}
