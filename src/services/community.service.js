import { supabase } from "../config/supabase.js";

const fields =
  "id,created_at,username,tag_id,title,description,community_tags(name)";
async function result(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}
export function getTags() {
  return result(
    supabase
      .from("community_tags")
      .select("id,name,slug,created_at")
      .order("created_at"),
  );
}
export function getCommunityMessages({ limit, offset, tag, order }) {
  const ascending = order === "oldest";
  let query = supabase
    .from("community")
    .select(fields)
    .order("created_at", { ascending })
    .order("id", { ascending });
  if (tag) query = query.eq("tag_id", tag);
  return result(query.range(offset, offset + limit - 1));
}
export function createPost(post) {
  return result(
    supabase.from("community").insert(post).select(fields).single(),
  );
}
