import { supabase } from "../config/supabase.js";

export async function setRating(userid, animeid, rating) {
  const { data, error } = await supabase
    .from("anime_rating")
    .insert({
      userid: userid,
      anime_id: Number(animeid),
      rating: rating,
    })
    .select()
    .single();

  if (error) {
    console.error("Supabase error:", error.message);
    throw error;
  }

  return data;
}
