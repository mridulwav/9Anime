import type { Anime, AnimeDetailStruct } from "../types/anime";
import { getLocalData, setLocalData } from "./localstorage";
const WISHLIST_STORAGE_KEY = "user_wishlist";

export function addToWishlist(anime: Anime | AnimeDetailStruct) {
  const wishlistAnime = getWishlist();

  const filtered = wishlistAnime.filter((item) => item.id != anime.id);

  const updated = [anime, ...filtered].slice(0, 30);
  setLocalData(WISHLIST_STORAGE_KEY, updated);
}

export function getWishlist(): Anime[] {
  const wishlist = getLocalData<unknown>(WISHLIST_STORAGE_KEY, []);

  if (!Array.isArray(wishlist)) return [];

  return wishlist.filter(
    (item): item is Anime =>
      typeof item === "object" &&
      item !== null &&
      typeof item.id === "number",
  );
}
