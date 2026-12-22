import { useQuery } from "@tanstack/react-query";
import { API_BASE_URL } from "../config/api";
import type { Anime, Page } from "../types/anime";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(API_BASE_URL + "/api/" + path, {
    ...options,
    signal: options.signal
      ? AbortSignal.any([options.signal, AbortSignal.timeout(20000)])
      : AbortSignal.timeout(20000),
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new ApiError(response.status, result?.error || "Unable to load data");
  }
  return response.json();
}

export function post<T>(path: string, body: object) {
  return request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
export function useApi<T>(path: string, enabled = true) {
  return useQuery({
    queryKey: [path],
    queryFn: ({ signal }) => request<T>(path, { signal }),
    enabled,
  });
}
export function useAnime(slug: string) {
  return useApi<{ data: Anime }>("anime/" + encodeURIComponent(slug), !!slug);
}
export const feeds = {
  trending: "home/popular?limit=18",
  recent: "home/recently-added?limit=18",
  rated: "catalog?sort=score&limit=10",
  genres: "genres",
  news: "news?limit=12&offset=0",
};
export function useFeed(path: string) {
  return useApi<Page<Anime>>(path);
}
