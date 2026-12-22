import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { render, API_BASE_URL, SITE_URL, feeds } from "../dist-ssr/render.js";

const template = await readFile("dist/index.html", "utf8");
const urls = new Set();
const errors = [];
const strict = process.env.SEO_REQUIRED === "1";
const endpoint = process.env.SEO_API_URL || API_BASE_URL;
const source = process.env.SEO_INPUT;
async function get(path) {
  const res = await fetch(endpoint + "/api/" + path, {
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw Error(path + " returned HTTP " + res.status);
  return res.json();
}
async function collect(route, limit) {
  const rows = [];
  const seen = new Set();
  for (let offset = 0; offset <= 100000;) {
    const result = await get(route + "limit=" + limit + "&offset=" + offset);
    if (!Array.isArray(result.data) || !result.pagination)
      throw Error("Missing pagination on " + route);
    for (const row of result.data) {
      if (!row.id || seen.has(row.id))
        throw Error("Invalid or repeated record on " + route);
      seen.add(row.id);
      rows.push(row);
    }
    if (!result.pagination.hasMore) return rows;
    if (!result.data.length) throw Error("Empty page on " + route);
    offset += result.data.length;
  }
  throw Error("Catalog exceeds pagination bound");
}
async function optional(promise, fallback) {
  try {
    return await promise;
  } catch (error) {
    errors.push(error.message);
    return fallback;
  }
}
async function snapshot() {
  if (source) return JSON.parse(await readFile(source, "utf8"));
  if (process.env.SEO_OFFLINE === "1")
    return { anime: [], news: [], trending: [] };
  const [anime, news, hot, recent] = await Promise.all([
    optional(collect("catalog?sort=id&", 500), []),
    optional(collect("news?", 50), []),
    optional(get(feeds.trending), {}),
    optional(get(feeds.recent), {}),
  ]);
  return { anime, news, trending: hot.data || [], recent: recent.data || [] };
}
function first(rows, size) {
  return {
    data: rows.slice(0, size),
    pagination: {
      limit: size,
      offset: 0,
      count: Math.min(size, rows.length),
      hasMore: rows.length > size,
    },
  };
}
function infinite(rows, size) {
  return { pages: [first(rows, size)], pageParams: [0] };
}
async function emit(path, cache = {}, index = true) {
  const { head, body, seed } = render(path, cache);
  if (!head.includes("<title") || !head.includes('rel="canonical"'))
    throw Error("Missing SEO head on " + path);
  const html = template
    .replace("<!--page-head-->", () => head)
    .replace(
      '<div id="root"></div>',
      () =>
        '<div id="root">' +
        body +
        '</div><script type="application/json" id="page-data">' +
        seed +
        "</script>",
    );
  const folder = join("dist", decodeURIComponent(path));
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, "index.html"), html);
  if (index && !head.includes('content="noindex')) urls.add(SITE_URL + path);
}

function taxonomy(items, key) {
  const map = new Map();
  for (const a of items) {
    for (const value of new Set(a[key] || [])) {
      if (
        typeof value !== "string" ||
        !value.trim() ||
        value.length > 100 ||
        value === "unknown" ||
        value === "." ||
        value === ".." ||
        /[\\/\x00-\x1f]/.test(value) ||
        Buffer.byteLength(value) > 240
      )
        continue;
      if (!map.has(value)) map.set(value, []);
      map.get(value).push(a);
    }
  }
  return map;
}
const { anime, news, trending, recent = [] } = await snapshot();
if (strict && (!anime.length || errors.length))
  throw Error("Full SEO build required. " + errors.join(", "));
if (errors.length)
  console.warn("Some SEO data was unavailable.", errors.join(", "));
const counts = new Map();
for (const row of anime) counts.set(row.slug, (counts.get(row.slug) || 0) + 1);
const valid = anime.filter(
  (a) =>
    typeof a.slug === "string" &&
    a.slug.length <= 200 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug) &&
    counts.get(a.slug) === 1 &&
    a.title,
);
if (strict && !valid.length) throw Error("No valid titles to publish");
const latest = [...valid].sort(
  (a, b) =>
    (b.created_at || "").localeCompare(a.created_at || "") || b.id - a.id,
);
const genres = taxonomy(latest, "genres");
const studios = taxonomy(latest, "studios");
const genreData = {
  data: [...genres.keys()].sort().map((genre) => ({ genre })),
};
// Listing seeds only need card fields. The featured carousel keeps full descriptions.
function card({ description, studios, created_at, ...item }) {
  return item;
}
for (const map of [studios, genres])
  for (const [key, entries] of map)
    map.set(key, entries.slice(0, 25).map(card));
const home = {};
if (trending.length) home[feeds.trending] = first(trending, 18);
if (recent.length || latest.length)
  home[feeds.recent] = first(
    (recent.length ? recent : latest)
      .slice(0, 18)
      .map((a, i) => (!trending.length && i < 5 ? a : card(a))),
    18,
  );
if (valid.length) {
  home[feeds.genres] = genreData;
  home[feeds.rated] = first(
    [...valid]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10)
      .map(card),
    10,
  );
  home["catalog?sort=title&limit=18"] = first(
    [...valid]
      .sort((a, b) => a.title.localeCompare(b.title))
      .slice(0, 18)
      .map(card),
    18,
  );
}
await writeFile("dist/200.html", template);
await emit("/", home);
await emit("/community");
await emit("/library", {}, false);
await emit("/news", { news: infinite(news, 12) }, !!news.length);
for (const story of news) {
  if (/^[a-f0-9-]{36}$/i.test(story.id) && story.title)
    await emit("/news/" + story.id, { ["news/" + story.id]: { data: story } });
}
await emit(
  "/browse",
  valid.length
    ? {
        [feeds.genres]: genreData,
        ["catalog?sort=recent&limit=24"]: infinite(
          latest.slice(0, 25).map(card),
          24,
        ),
      }
    : {},
);
for (const [kind, map] of [
  ["genre", genres],
  ["studio", studios],
]) {
  for (const [name, rows] of map) {
    const filters = new URLSearchParams({
      sort: "recent",
      limit: "24",
      [kind]: name,
    });
    await emit("/" + kind + "/" + encodeURIComponent(name), {
      [feeds.genres]: genreData,
      ["catalog?" + filters]: infinite(rows, 24),
    });
  }
}
for (const a of valid)
  await emit("/anime/" + a.slug, { ["anime/" + a.slug]: { data: a } });

const xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
const namespace = ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
function escapeUrl(url) {
  return url
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
if (valid.length) {
  const rows = [...urls];
  const files = [];
  for (let start = 0; start < rows.length; start += 40000) {
    const file = "sitemap-" + (files.length + 1) + ".xml";
    const content = rows
      .slice(start, start + 40000)
      .map((url) => "<url><loc>" + escapeUrl(url) + "</loc></url>")
      .join("\n");
    await writeFile(
      "dist/" + file,
      xml + "<urlset" + namespace + ">\n" + content + "\n</urlset>",
    );
    files.push(file);
  }
  await writeFile(
    "dist/sitemap_index.xml",
    xml +
      "<sitemapindex" +
      namespace +
      ">\n" +
      files
        .map(
          (file) =>
            "<sitemap><loc>" +
            escapeUrl(SITE_URL + "/" + file) +
            "</loc></sitemap>",
        )
        .join("\n") +
      "\n</sitemapindex>",
  );
  await writeFile(
    "dist/robots.txt",
    "User-agent: *\nAllow: /\n\nSitemap: " + SITE_URL + "/sitemap_index.xml\n",
  );
} else
  console.warn(
    "Keeping the checked-in sitemap. Deploy the catalog API first for detail and taxonomy HTML.",
  );
console.log(
  "Rendered",
  urls.size,
  "indexable pages including",
  valid.length,
  "anime and",
  genres.size + studios.size,
  "genres and studios.",
);
