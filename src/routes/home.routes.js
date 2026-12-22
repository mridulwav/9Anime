import {
  getAllAnime,
  getRecentlyAdded,
  getTopAnime,
  randomAnime,
} from "../services/home.service.js";
import { catalog } from "../services/catalog.service.js";
import { isValidName, parseInteger } from "../utils/validators.js";

export function pagination(query, defaultLimit = 20, max = 50) {
  const limit = parseInteger(query.limit, {
    fallback: defaultLimit,
    min: 1,
    max,
  });
  const offset = parseInteger(query.offset, {
    fallback: 0,
    min: 0,
    max: 100000,
  });
  return limit && offset !== null ? { limit, offset } : null;
}

export function page(items, { limit, offset }) {
  const data = items.slice(0, limit);
  return {
    data,
    pagination: {
      limit,
      offset,
      count: data.length,
      hasMore: items.length > limit,
    },
  };
}

export default async function homeRoutes(app) {
  app.get("/api/home/random-anime", () => randomAnime());
  for (const [name, load] of Object.entries({
    "all-anime": getAllAnime,
    popular: getTopAnime,
    "recently-added": getRecentlyAdded,
  })) {
    app.get("/api/home/" + name, async (request, reply) => {
      const bounds = pagination(request.query, name === "all-anime" ? 20 : 10);
      if (!bounds)
        return reply.code(400).send({ error: "Invalid limit or offset" });
      return page(await load(bounds.limit + 1, bounds.offset), bounds);
    });
  }
  app.get("/api/catalog", async (request, reply) => {
    const { q, genre, studio, sort = "recent", type, audio } = request.query;
    const bounds = pagination(request.query, 24, sort === "id" ? 500 : 50);
    if (
      !bounds ||
      !["title", "score", "recent", "id"].includes(sort) ||
      [q, genre, studio, type].some(
        (value) => value !== undefined && !isValidName(value),
      ) ||
      (audio !== undefined && !["sub", "dub"].includes(audio)) ||
      (q !== undefined && q.trim().length < 2)
    ) {
      return reply
        .code(400)
        .send({ error: "Invalid catalog filters or pagination" });
    }
    const data = await catalog({
      ...bounds,
      limit: bounds.limit + 1,
      q: q?.trim(),
      genre,
      studio,
      sort,
      type,
      audio,
    });
    return page(data, bounds);
  });
}
