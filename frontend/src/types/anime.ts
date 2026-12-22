export interface Anime {
  id: number;
  title: string;
  slug: string;
  poster?: string | null;
  background_image?: string | null;
  description?: string | null;
  aired_on?: string | null;
  status?: string | null;
  genres?: string[] | null;
  studios?: string[] | null;
  type?: string | null;
  episode_count?: number;
  duration?: string | null;
  is_sub?: number | null;
  is_dub?: number | null;
  score?: number | null;
  rating?: string | null;
}
export type Page<T> = { data: T[]; pagination: { hasMore: boolean } };
export type Article = {
  id: string;
  title: string;
  description: string;
  author?: string;
  img_link?: string;
  tags?: { name: string } | null;
};
