import { useMemo, useSyncExternalStore } from "react";
import type { Anime } from "../types/anime";
const memory = new Map<string, string>();
function raw(key: string) {
  if (memory.has(key)) return memory.get(key);
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function decode<T>(value: string | null | undefined, fallback: T) {
  try {
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}
export function getLocalData<T>(key: string, fallback: T): T {
  return decode(raw(key), fallback);
}
export function setLocalData<T>(key: string, data: T) {
  const value = JSON.stringify(data);
  if (raw(key) === value) return;
  try {
    localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  window.dispatchEvent(new Event("nine-change"));
}
function subscribe(fn: () => void) {
  window.addEventListener("nine-change", fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener("nine-change", fn);
    window.removeEventListener("storage", fn);
  };
}
export function useLocal<T>(key: string, fallback: T) {
  const value = useSyncExternalStore(
    subscribe,
    () => raw(key),
    () => null,
  );
  const parsed = useMemo(() => decode<T | null>(value, null), [value]);
  return parsed ?? fallback;
}

export type Entry = Anime & { episodeId?: number; episodeNumber?: number };
export type Shelf = "watchlist" | "recentlyViewed" | "watching";
function valid(list: Entry[]) {
  return Array.isArray(list)
    ? list.filter(
        (a) => a && typeof a.slug === "string" && typeof a.title === "string",
      )
    : [];
}
export function useShelf(key: Shelf) {
  return valid(useLocal<Entry[]>(key, []));
}
export function remember(key: Shelf, item: Entry, remove = false) {
  const list = valid(getLocalData<Entry[]>(key, [])).filter(
    (other) => other.slug !== item.slug,
  );
  const compact = { ...item, description: undefined };
  setLocalData(
    key,
    remove
      ? list
      : [compact, ...list].slice(0, key === "watchlist" ? 1000 : 40),
  );
}
