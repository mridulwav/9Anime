export type Tag = { id: number; name: string; slug: string };
export type Post = {
  id: number;
  title: string;
  description: string;
  username: string;
  created_at: string;
  tag_id: number;
  community_tags?: { name: string } | null;
};
