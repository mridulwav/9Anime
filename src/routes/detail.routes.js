import {
  getAnimeBySlug,
  getEpisodes,
  getEpisodeSources,
} from "../services/animedetail.service.js";
import { setRating } from "../services/rating.service.js";
import {
  isValidSlug,
  isValidId,
  isValidUuid,
  parseInteger,
} from "../utils/validators.js";

export default async function detailRoutes(app) {
  // Get anime details
  app.get("/api/anime/:slug", async (request, reply) => {
    try {
      const { slug } = request.params;

      if (!isValidSlug(slug)) {
        return reply.code(400).send({ error: "Invalid slug" });
      }

      const anime = await getAnimeBySlug(slug);

      if (!anime) {
        return reply.code(404).send({ error: "Anime not found" });
      }

      return { data: anime };
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to fetch anime" });
    }
  });

  // Get episodes
  app.get("/api/anime/:slug/episodes", async (request, reply) => {
    const { slug } = request.params;
    const limit = parseInteger(request.query.limit, {
      fallback: 50,
      min: 1,
      max: 100,
    });
    const offset = parseInteger(request.query.offset, {
      fallback: 0,
      min: 0,
      max: 100000,
    });

    if (!isValidSlug(slug)) {
      return reply.code(400).send({ error: "Invalid slug" });
    }

    if (limit === null || offset === null) {
      return reply.code(400).send({ error: "Invalid limit or offset" });
    }

    try {
      const ep = await getEpisodes(slug, limit, offset);

      if (!ep) {
        return reply.code(404).send({ error: "Episodes not found" });
      }

      return {
        data: ep,
      };
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to fetch episodes" });
    }
  });

  // Get episode sources
  app.get("/api/episodes/:epnumber", async (request, reply) => {
    try {
      const { epnumber } = request.params;

      if (!isValidId(epnumber)) {
        return reply.code(400).send({ error: "Invalid episode" });
      }

      const ep = await getEpisodeSources(epnumber);

      if (!ep) {
        return reply.code(404).send({ error: "Episode not found" });
      }

      return { data: ep };
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to fetch episode sources" });
    }
  });

  //set Ratings
  app.post("/api/anime/:anime_id/rating", async (request, reply) => {
    const { anime_id } = request.params;
    const { userid, rating } = request.body ?? {};

    if (!isValidId(anime_id)) {
      return reply.code(400).send({ error: "Invalid anime id" });
    }

    if (!isValidUuid(userid)) {
      return reply.code(400).send({ error: "Invalid user id" });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
      return reply.code(400).send({ error: "Invalid rating" });
    }

    try {
      const data = await setRating(userid, anime_id, rating);

      return reply.code(201).send({ success: true, data });
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to Set Ratings" });
    }
  });
}
