import { catalog } from "./catalog.service.js";
export function getStudioAnime(studio) {
  return catalog({ studio, limit: 1000, sort: "title" });
}
