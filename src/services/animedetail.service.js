import { supabase } from "../config/supabase.js";

import { fields, withCount } from "./catalog.service.js";

export async function getAnimeBySlug(slug) {
  const { data, error } = await supabase
    .from("anime")
    .select(fields)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data ? withCount(data) : null;
}
export async function getEpisodes(slug, limit = 10, offset = 0) {
  // 1. Find the anime
  const { data: anime, error: animeError } = await supabase
    .from("anime")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (animeError) throw animeError;
  if (!anime) return null;

  // 2. Fetch episodes for that anime
  const { data: episodes, error: episodesError } = await supabase
    .from("episodes")
    .select("id, episode_number, title")
    .eq("anime_id", anime.id)
    .order("episode_number", { ascending: true })
    .order("id")
    .range(offset, offset + limit - 1);

  if (episodesError) throw episodesError;

  return { episodes };
}

export async function getEpisodeSources(epnumber) {
  const { data, error: episodeError } = await supabase
    .from("episode_sources")
    .select("*")
    .eq("episode_id", epnumber);

  if (episodeError) throw episodeError;
  return data;
}
