import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";

process.env.SUPABASE_URL = "https://example.invalid";
process.env.SUPABASE_PUBLISHABLE_KEY = "test-only";
const original = globalThis.fetch;
const calls = [];
let respond;
globalThis.fetch = async (input, init) => {
  const req = new Request(input, init);
  const url = new URL(req.url);
  assert.equal(url.host, "example.invalid");
  const call = {
    path: url.pathname.split("/").pop(),
    query: url.searchParams,
    method: req.method,
    body: req.method === "POST" ? await req.json() : null,
  };
  calls.push(call);
  const response = respond(call);
  return response instanceof Response ? response : Response.json(response);
};
const { buildApp } = await import("../src/app.js");
const app = await buildApp({ logger: false });
beforeEach(() => {
  calls.length = 0;
  respond = () => [];
});
after(async () => {
  await app.close();
  globalThis.fetch = original;
});
const anime = {
  id: 123,
  title: "Star",
  slug: "star",
  episodes: [{ count: 6 }],
};
test("invalid limits, ids and filters never reach the database", async () => {
  for (const url of [
    "/api/catalog?limit=1000",
    "/api/catalog?offset=-2",
    "/api/catalog?sort=bad",
    "/api/catalog?audio=no",
    "/api/catalog?q=x",
    "/api/home/popular?limit=3.4",
    "/api/episodes/invalid",
    "/api/community?tag=-1",
    "/api/anime/not_a_slug",
  ]) {
    assert.equal((await app.inject(url)).statusCode, 400, url);
  }
  assert.equal(calls.length, 0);
});
test("catalog returns counts in one request with precise pagination", async () => {
  respond = () => [anime, { ...anime, id: 124 }];
  const result = await app.inject(
    "/api/catalog?genre=Action&sort=score&audio=dub&limit=1&q=some%26thing",
  );
  assert.equal(result.statusCode, 200);
  assert.equal(result.json().data[0].episode_count, 6);
  assert.equal(result.json().pagination.hasMore, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].query.get("genres"), "cs.{Action}");
  assert.equal(calls[0].query.get("title"), "ilike.%some&thing%");
  assert.equal(calls[0].query.get("is_dub"), "gt.0");
  assert.match(calls[0].query.get("select"), /episodes\(count\)/);
  respond = () => [anime];
  assert.equal(
    (await app.inject("/api/home/all-anime?limit=1")).json().pagination.hasMore,
    false,
  );
});
test("details embed the count and preserve missing-title status", async () => {
  respond = () => [anime];
  const result = await app.inject("/api/anime/star");
  assert.equal(result.statusCode, 200);
  assert.equal(result.json().data.episode_count, 6);
  assert.equal(calls.length, 1);
  respond = () => [];
  assert.equal((await app.inject("/api/anime/missing")).statusCode, 404);
  assert.equal(
    (await app.inject("/api/anime/missing/episodes")).statusCode,
    404,
  );
});
test("trending preserves provider order, de-duplicates and fills gaps", async () => {
  respond = ({ path, query }) =>
    path === "trending"
      ? [{ ani_id: 4 }, { ani_id: 2 }, { ani_id: 4 }]
      : query.has("ani_id")
        ? [
            { ...anime, ani_id: 2, id: 2 },
            { ...anime, ani_id: 4, id: 4 },
          ]
        : [anime];
  const response = await app.inject("/api/home/popular?limit=3");
  assert.deepEqual(
    response.json().data.map((a) => a.id),
    [4, 2, 123],
  );
});
test("news resolves the news_tags table", async () => {
  respond = ({ path }) =>
    path === "news" ? [{ id: "a", tag: "b" }] : [{ id: "b", name: "Update" }];
  const response = await app.inject("/api/news");
  assert.equal(calls[1].path, "news_tags");
  assert.equal(response.json().data[0].tags.name, "Update");
});
test("episode fetch errors are distinct from an empty set of tracks", async () => {
  respond = () => Response.json({ message: "DB issue" }, { status: 400 });
  assert.equal((await app.inject("/api/episodes/23")).statusCode, 500);
  respond = () => [];
  assert.deepEqual((await app.inject("/api/episodes/23")).json().data, []);
});
test("thread creation validates content, strips extra properties and rate limits", async () => {
  const url = "/api/community",
    method = "POST";
  assert.equal(
    (await app.inject({ method, url, payload: {} })).statusCode,
    400,
  );
  respond = ({ body }) => [body];
  const payload = {
    username: "Guest_101",
    user_id: "be2691d1-2a30-490d-aeda-b51fe08ba9f1",
    title: "  Hello  ",
    tag_id: 1,
    description: "What is new?",
    extra: true,
  };
  const result = await app.inject({ url, method, payload });
  assert.equal(result.statusCode, 201);
  assert.equal(calls[0].body.title, "Hello");
  assert.equal(calls[0].body.extra, undefined);
  assert.equal((await app.inject({ url, method, payload })).statusCode, 429);
});
