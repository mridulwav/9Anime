import { supabase } from "../config/supabase.js";

export const fields =
  "id,title,slug,poster,background_image,description,genres,studios,aired_on,status,duration,is_sub,is_dub,rating,score,type,created_at,episodes(count)";

export function withCount({ episodes, ...anime }) {
  return { ...anime, episode_count: episodes?.[0]?.count ?? 0 };
}

export async function rows(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data.map(withCount);
}

export function catalog({
  limit = 20,
  offset = 0,
  sort = "recent",
  genre,
  studio,
  q,
  type,
  audio,
} = {}) {
  let query = supabase.from("anime").select(fields);
  if (genre) query = query.contains("genres", [genre]);
  if (studio) query = query.contains("studios", [studio]);
  if (type) query = query.eq("type", type);
  if (audio) query = query.gt("is_" + audio, 0);
  if (q) query = query.ilike("title", "%" + q.replace(/[\\%_]/g, "\\$&") + "%");
  if (sort === "title") query = query.order("title");
  if (sort === "score")
    query = query.order("score", { ascending: false, nullsFirst: false });
  if (sort === "recent")
    query = query.order("created_at", { ascending: false });
  return rows(
    query
      .order("id", { ascending: sort !== "recent" })
      .range(offset, offset + limit - 1),
  );
}
