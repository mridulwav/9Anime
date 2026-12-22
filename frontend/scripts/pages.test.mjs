import { test } from "node:test";
import assert from "node:assert/strict";
import { render, SITE_URL, feeds } from "../dist-ssr/render.js";
const anime = {
  id: 1,
  slug: "night-train",
  title: "Night Train",
  type: "TV",
  genres: ["Action & Adventure"],
  studios: ["Frontier"],
  episode_count: 12,
  description:
    "An overnight railway journey.</script><script>alert(123)</script>",
};
const data = { data: [anime], pagination: { hasMore: false } };
const pages = { pages: [data], pageParams: [0] };
test("initial HTML includes one title, local canonical and correct schema for details", () => {
  const { head, body, seed } = render("/anime/night-train", {
    "anime/night-train": { data: anime },
  });
  assert.equal(head.match(/<title/g)?.length, 1);
  assert.ok(head.includes('href="' + SITE_URL + '/anime/night-train"'));
  assert.ok(head.includes("Night Train"));
  assert.ok(body.includes('href="/genre/Action%20%26%20Adventure"'));
  assert.ok(body.includes('"@type":"TVSeries"'));
  assert.ok(body.includes('"numberOfEpisodes":12'));
  assert.ok(!seed.includes("</script>"));
  assert.ok(!body.includes("<script>alert"));
});
test("public landing pages have headings, social tags and route-specific canonicals", () => {
  for (const [path, cache] of [
    ["/", { [feeds.trending]: data }],
    ["/browse", { "catalog?sort=recent&limit=24": pages }],
    [
      "/genre/Action%20%26%20Adventure",
      { "catalog?sort=recent&limit=24&genre=Action+%26+Adventure": pages },
    ],
    [
      "/studio/Frontier",
      { "catalog?sort=recent&limit=24&studio=Frontier": pages },
    ],
    ["/news", { news: pages }],
    ["/community", {}],
  ]) {
    const { head, body } = render(path, cache);
    assert.ok(
      head.includes('rel="canonical" href="' + SITE_URL + path + '"'),
      path,
    );
    assert.ok(
      head.includes('name="twitter:card"') &&
        head.includes('property="og:title"'),
      path,
    );
    assert.equal(body.match(/<h1[ >]/g)?.length, 1, path);
    assert.ok(!head.includes("noindex"), path);
  }
});
test("personal pages, searches, episode players and unknown routes are excluded", () => {
  for (const path of [
    "/library",
    "/browse?q=Cat",
    "/anime/night-train/episodes",
    "/anime/night-train/episodes/17",
    "/missing",
  ]) {
    assert.ok(render(path, {}).head.includes("noindex,follow"), path);
  }
});
