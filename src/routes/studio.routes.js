import { isValidName } from "../utils/validators.js";
import { getStudioAnime } from "../services/studio.service.js";

export default async function studioRoutes(app) {
  app.get("/api/studio/:slug", async (request, reply) => {
    const { slug } = request.params;
    if (!isValidName(slug)) {
      return reply.code(400).send({ error: "Invalid studio" });
    }
    try {
      const response = await getStudioAnime(slug);
      return reply.send({ data: response });
    } catch (error) {
      return reply.code(500).send({ error: "Failed to fetch anime" });
    }
  });
}
