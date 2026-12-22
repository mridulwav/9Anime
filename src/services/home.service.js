import { supabase } from "../config/supabase.js";
import { catalog, rows, fields } from "./catalog.service.js";

export async function getTopAnime(limit = 10, offset = 0) {
  const { data, error } = await supabase
    .from("trending")
    .select("ani_id")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(100);
  if (error) throw error;
  const ids = [...new Set(data.map((item) => item.ani_id).filter(Boolean))];
  const candidates = ids.length
    ? await rows(
        supabase
          .from("anime")
          .select(fields + ",ani_id")
          .in("ani_id", ids)
          .order("id"),
      )
    : [];
  const byId = new Map(candidates.map((item) => [item.ani_id, item]));
  const ranked = ids.map((id) => byId.get(id)).filter(Boolean);
  // Keep discovery useful when the latest trending imports haven't reached our catalog.
  if (ranked.length < offset + limit) {
    const fallback = await catalog({
      limit: Math.min(offset + limit, 150),
      sort: "score",
    });
    const used = new Set(ranked.map((a) => a.id));
    ranked.push(...fallback.filter((a) => !used.has(a.id)));
  }
  return ranked.slice(offset, offset + limit);
}

export function getRecentlyAdded(limit, offset) {
  return catalog({ limit, offset, sort: "recent" });
}
export function getAllAnime(limit, offset) {
  return catalog({ limit, offset, sort: "id" });
}

export async function randomAnime() {
  const { data, error } = await supabase.rpc("get_random_anime");
  if (error) throw error;
  return data;
}
