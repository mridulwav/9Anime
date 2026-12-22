import Fastify from "fastify";

import cors from "@fastify/cors";

import homeRouters from "./routes/home.routes.js";
import searchRoutes from "./routes/search.routes.js";
import detailRoutes from "./routes/detail.routes.js";
import genreRoutes from "./routes/genre.routes.js";
import studioRoutes from "./routes/studio.routes.js";
import communityRoutes from "./routes/community.routes.js";
import recommendationRoutes from "./routes/recommendation.routes.js";
import newsRoutes from "./routes/news.routes.js";

export async function buildApp(options = {}) {
  const app = Fastify({ logger: true, ...options });
  app.setErrorHandler((error, request, reply) => {
    if (error.statusCode >= 400 && error.statusCode < 500)
      return reply.code(error.statusCode).send({ error: "Invalid request" });
    request.log.error(error);
    return reply
      .code(500)
      .send({ error: "The service is temporarily unavailable." });
  });

  app.get("/health", async () => ({
    status: "ok",
    service: "anime-core-api",
  }));

  await app.register(cors, {
    origin: process.env.FRONTEND_URL?.split(",").map((origin) =>
      origin.trim(),
    ) || [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:5174",
    ],
  });
  await app.register(homeRouters);
  await app.register(searchRoutes);
  await app.register(detailRoutes);
  await app.register(genreRoutes);
  await app.register(studioRoutes);
  await app.register(communityRoutes);
  await app.register(recommendationRoutes);
  await app.register(newsRoutes);

  return app;
}
