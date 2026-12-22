import { z } from "zod";
import {
  getTags,
  getCommunityMessages,
  createPost,
} from "../services/community.service.js";
import { isValidId } from "../utils/validators.js";
import { pagination } from "./home.routes.js";

const thread = z.object({
  user_id: z.uuid(),
  username: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9_]{3,40}$/),
  tag_id: z.number().int().positive(),
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(5).max(4000),
});

export default async function communityRoutes(app) {
  app.get("/api/community/tags", () => getTags());
  app.get("/api/community", async (request, reply) => {
    const { order = "newest", tag } = request.query;
    const bounds = pagination(request.query, 20);
    if (
      !bounds ||
      !["oldest", "newest"].includes(order) ||
      (tag !== undefined && !isValidId(tag))
    )
      return reply.code(400).send({ error: "Invalid community filter" });
    return getCommunityMessages({ ...bounds, order, tag });
  });

  const cooldowns = new Map();
  app.post("/api/community", { bodyLimit: 20000 }, async (request, reply) => {
    const result = thread.safeParse(request.body);
    if (!result.success)
      return reply
        .code(400)
        .send({ error: "Check the topic, title and message lengths." });
    const now = Date.now();
    for (const [key, until] of cooldowns)
      if (until <= now) cooldowns.delete(key);
    if (cooldowns.has(request.ip))
      return reply
        .code(429)
        .send({ error: "Please wait 20 seconds before posting again." });
    cooldowns.set(request.ip, now + 20000);
    try {
      const post = await createPost(result.data);
      return reply.code(201).send(post);
    } catch (error) {
      cooldowns.delete(request.ip);
      if (error.code === "23503")
        return reply.code(400).send({ error: "Choose an existing topic." });
      throw error;
    }
  });
}
