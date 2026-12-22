import { supabase } from "../config/supabase.js";

const COLUMNS = "id, img_link, title, description, author, tag";

// Looks up the tag rows for these news items and attaches each as `tags`
async function attachTags(items) {
  const ids = [...new Set(items.map((item) => item.tag).filter(Boolean))];

  if (!ids.length) {
    return items.map((item) => ({ ...item, tags: null }));
  }

  const { data, error } = await supabase
    .from("news_tags")
    .select("*")
    .in("id", ids);

  if (error) throw error;

  const tagsById = new Map(data.map((tag) => [tag.id, tag]));

  return items.map((item) => ({
    ...item,
    tags: tagsById.get(item.tag) ?? null,
  }));
}

export async function getNews({ limit = 10, offset = 0, tagId } = {}) {
  let query = supabase
    .from("news")
    .select(COLUMNS)
    .order("title", { ascending: true })
    .order("id", { ascending: true })
    .range(offset, offset + limit - 1);

  if (tagId) query = query.eq("tag", tagId);

  const { data, error } = await query;

  if (error) throw error;

  return attachTags(data);
}

export async function getNewsById(id) {
  const { data, error } = await supabase
    .from("news")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const [news] = await attachTags([data]);

  return news;
}
