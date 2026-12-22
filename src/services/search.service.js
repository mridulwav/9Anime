import { catalog } from "./catalog.service.js";
export function search(q) {
  return catalog({ q, sort: "score", limit: 10 });
}
