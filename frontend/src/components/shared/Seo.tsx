import { useLocation } from "react-router-dom";
import { SITE_URL } from "../../config/api";
import toPlainText from "../../services/htmlparser";

type Props = {
  name: string;
  description: string;
  image?: string | null;
  hidden?: boolean;
  article?: boolean;
  schema?: Record<string, unknown>;
  path?: string;
};
export default function Seo({
  name,
  description,
  image,
  hidden = false,
  article = false,
  schema,
  path,
}: Props) {
  const { pathname } = useLocation();
  const route = (path || pathname).replace(/\/+$/, "") || "/";
  const url = SITE_URL + route;
  const title = name + " | 9Anime";
  const text = toPlainText(description);
  const summary =
    text.length > 160 ? text.slice(0, 157).replace(/\s+\S*$/, "") + "…" : text;
  const cover = image?.startsWith("https://") ? image : SITE_URL + "/logo.png";
  const graph: object[] = [
    {
      "@type": "WebSite",
      "@id": SITE_URL + "/#website",
      name: "9Anime",
      url: SITE_URL + "/",
    },
  ];
  if (schema)
    graph.push({
      ...schema,
      name: schema.name || name,
      description: summary,
      url,
      image: cover,
    });
  if (route !== "/")
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "9Anime",
          item: SITE_URL + "/",
        },
        { "@type": "ListItem", position: 2, name, item: url },
      ],
    });
  return (
    <>
      <title data-prerender="">{title}</title>
      <meta data-prerender="" name="description" content={summary} />
      <meta
        data-prerender=""
        name="robots"
        content={
          hidden ? "noindex,follow" : "index,follow,max-image-preview:large"
        }
      />
      <link data-prerender="" rel="canonical" href={url} />
      <meta data-prerender="" property="og:site_name" content="9Anime" />
      <meta
        data-prerender=""
        property="og:type"
        content={article ? "article" : "website"}
      />
      <meta data-prerender="" property="og:title" content={title} />
      <meta data-prerender="" property="og:description" content={summary} />
      <meta data-prerender="" property="og:url" content={url} />
      <meta data-prerender="" property="og:image" content={cover} />
      <meta
        data-prerender=""
        name="twitter:card"
        content="summary_large_image"
      />
      <meta data-prerender="" name="twitter:title" content={title} />
      <meta data-prerender="" name="twitter:description" content={summary} />
      <meta data-prerender="" name="twitter:image" content={cover} />
      {!hidden && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": graph,
            }).replace(/</g, "\\u003c"),
          }}
        />
      )}
    </>
  );
}
