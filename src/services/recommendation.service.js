import { supabase } from "../config/supabase.js";
import { fields, rows } from "./catalog.service.js";

export async function getRecommendations(slug, limit = 20) {
  const { data: anime, error } = await supabase
    .from("anime")
    .select("id,genres,studios")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!anime) return null;
  if (!anime.genres?.length) return [];
  // Rank a bounded shortlist, with one embedded count query for the final picks.
  const { data: matches, error: matchError } = await supabase
    .from("anime")
    .select("id,genres,studios,score")
    .overlaps("genres", anime.genres)
    .neq("id", anime.id)
    .order("score", { ascending: false, nullsFirst: false })
    .order("id")
    .limit(250);
  if (matchError) throw matchError;
  const similarity = (item) => {
    const shared = item.genres.filter((g) => anime.genres.includes(g)).length;
    const sameStudio = item.studios?.some((s) => anime.studios?.includes(s));
    return (
      shared / (anime.genres.length + item.genres.length - shared) +
      (sameStudio ? 0.1 : 0)
    );
  };
  const ids = matches
    .sort((a, b) => similarity(b) - similarity(a))
    .slice(0, limit)
    .map((a) => a.id);
  if (!ids.length) return [];
  const results = await rows(
    supabase.from("anime").select(fields).in("id", ids),
  );
  return results.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}
