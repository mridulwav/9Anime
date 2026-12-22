# Search and sharing

The public site origin defaults to `https://9anime.onslate.in`. Set `VITE_SITE_URL` before building if the canonical domain changes. The API origin is configured independently.

## What gets indexed

| Route | Rendering and indexing |
| --- | --- |
| Home and browse | Initial HTML includes catalog links and collection metadata. |
| Anime details | Synopsis, poster, genres, studios and available counts. Structured data uses TVSeries, Movie or CreativeWork according to format. |
| Genres and studios | Unique title, canonical, description and a first page of catalog links. |
| News | Article pages use their title, text, artwork and available author. Empty news feeds stay out of the index. |
| Community | A public overview with live discussions loaded from the API. |
| Library, player, filtered searches, error routes | The rendered page requests no indexing. These routes stay outside the sitemap. |

Every page supplies its own metadata through React, including Open Graph and Twitter cards. Dynamic episode links can be followed from the series page. The title page is the search landing page for a series. Structured data excludes invented review counts and stream details.

## Production build

From `frontend`, run `npm ci`, then `SEO_REQUIRED=1 npm run build`. The Vite server build runs only during generation. The resulting website is static and needs no Node process on the frontend host. The backend serves `/api/catalog?sort=id&limit=500&offset=0` and subsequent pages. The build also reads news and home feeds. It needs no database key. Optionally point `SEO_API_URL` at the server reachable from CI.

The strict setting fails the build if a required request fails or no valid catalog is available. Without it the build can emit a reduced site with the checked-in sitemap during API outages. `SEO_OFFLINE=1` is for build checks. `SEO_INPUT` can point to an exported JSON object with arrays named `anime`, `trending`, `recent` and `news` for a reproducible snapshot. Keep only public fields in that file. Only use trusted snapshots for deployments.

For example, an Nginx static host can resolve real page directories before falling through to the client router.

```nginx
location / {
    try_files $uri/index.html $uri /200.html;
}
```

On other hosts, use the equivalent directory-index behavior. Serve pre-rendered paths as HTML. Keep assets, verification files and XML outside broad rewrites. Pass API requests to Fastify if both services use the same origin. Unknown routes should return HTTP 404 where supported. A client-side catch-all renders a noindex page but cannot change HTTP status.

## Release checks

- View source on a real title, a genre with spaces, a studio and a published article. Check the single canonical, heading, synopsis and related links before JavaScript runs.
- Fetch `/robots.txt`, `/sitemap_index.xml` and the referenced `/sitemap-1.xml`. The build generates these files from the same snapshot as the pages. The optional Python sitemap utility also emits an index and child files.
- Keep the existing Google verification file. Submit the index to Search Console after deployment. Inspect representative URLs, redirects and indexing status. Check mobile performance against the deployed image hosts.
- Rebuild after imports and when the public origin changes. Search visibility depends on crawlability, original content, links and search-engine decisions. These checks cannot guarantee placement.
