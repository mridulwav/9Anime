import { search } from "../services/search.service.js";

export default async function searchRoutes(app) {
  app.get("/api/search", async (request, reply) => {
    const { q } = request.query;

    if (typeof q !== "string" || !q.trim()) {
      return reply.code(400).send({
        error: "Search query is required",
      });
    }
    if (q.trim().length < 2 || q.length > 100) {
      return reply.code(400).send({
        error: "Query must be longer than 2 and shorter than 100 characters",
      });
    }
    try {
      const data = await search(q.trim());
      return { data };
    } catch (e) {
      return reply.code(500).send({
        error: "Failed to search anime",
      });
    }
  });
}
