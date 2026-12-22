import { supabase } from "../config/supabase.js";
import { catalog } from "./catalog.service.js";
export async function getAllGenre() {
  const { data, error } = await supabase.rpc("get_anime_genres");
  if (error) throw error;
  return data;
}
export function getGenreAnime(genre, limit, offset) {
  return catalog({ genre, limit, offset, sort: "title" });
}
