export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/$/,
  "",
);
export const SITE_URL = (
  import.meta.env.VITE_SITE_URL || "https://9anime.onslate.in"
).replace(/\/$/, "");
