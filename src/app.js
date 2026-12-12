import Fastify from "fastify";

import cors from "@fastify/cors";

import homeRouters from "./routes/home.routes.js";
import serachRoutes from "./routes/search.routes.js";
import detailRoutes from "./routes/detail.routes.js";
import genreRoutes from "./routes/genre.routes.js";
import studioRoutes from "./routes/studio.router.js";
import communityRoutes from "./routes/community.routes.js";
import recommendationRoutes from "./routes/recommendation.routes.js";
import newsRoutes from "./routes/news.routes.js";

export async function buildApp() {
  const app = Fastify({ logger: true });

  app.get("/health", async () => ({
    status: "ok",
    service: "anime-core-api",
  }));

  await app.register(cors, {
    origin: process.env.FRONTEND_URL || "http://localhost:5174",
  });
  await app.register(homeRouters);
  await app.register(serachRoutes);
  await app.register(detailRoutes);
  await app.register(genreRoutes);
  await app.register(studioRoutes);
  await app.register(communityRoutes);
  await app.register(recommendationRoutes);
  await app.register(newsRoutes);
 
  return app;
}
