import { getNews, getNewsById } from "../services/news.service.js";
import { parseInteger } from "../utils/validators.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value) {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export default async function newsRoutes(app) {
  // List news. Optional ?tag=<tag uuid>
  app.get("/api/news", async (request, reply) => {
    const { tag } = request.query;
    const limit = parseInteger(request.query.limit, {
      fallback: 10,
      min: 1,
      max: 50,
    });
    const offset = parseInteger(request.query.offset, {
      fallback: 0,
      min: 0,
      max: 100000,
    });

    if (limit === null || offset === null) {
      return reply.code(400).send({ error: "Invalid limit or offset" });
    }

    if (tag !== undefined && !isValidUuid(tag)) {
      return reply.code(400).send({ error: "Invalid tag" });
    }

    try {
      const data = await getNews({ limit, offset, tagId: tag });

      return {
        data,
        pagination: {
          limit,
          offset,
          count: data.length,
          hasMore: data.length === limit,
        },
      };
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to fetch news" });
    }
  });

  // One news item by its id
  app.get("/api/news/:id", async (request, reply) => {
    const { id } = request.params;

    if (!isValidUuid(id)) {
      return reply.code(400).send({ error: "Invalid news id" });
    }

    try {
      const news = await getNewsById(id);

      if (!news) {
        return reply.code(404).send({ error: "News not found" });
      }

      return { data: news };
    } catch (error) {
      request.log.error(error);
      return reply.code(500).send({ error: "Failed to fetch news" });
    }
  });
}