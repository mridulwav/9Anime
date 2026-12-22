import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import {
  QueryClient,
  QueryClientProvider,
  dehydrate,
} from "@tanstack/react-query";
import App from "./App";
export { API_BASE_URL, SITE_URL } from "./config/api";
export { feeds } from "./services/ApiClient";

// The browser refreshes this snapshot immediately. Never seed visitor state.
export function render(path: string, cache: Record<string, unknown>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  for (const [key, data] of Object.entries(cache))
    client.setQueryData([key], data, { updatedAt: 1 });
  const html = renderToString(
    <QueryClientProvider client={client}>
      <StaticRouter location={path}>
        <App />
      </StaticRouter>
    </QueryClientProvider>,
  );
  const seed = JSON.stringify({ path, cache: dehydrate(client) }).replace(
    /</g,
    "\\u003c",
  );
  client.clear();
  // React hoists document metadata and preload hints before the app markup.
  const head: string[] = [];
  const body = html.replace(
    /<title\b[^>]*>[^<]*<\/title>|<(?:meta|link)\b[^>]*\/>/g,
    (tag) => {
      head.push(tag);
      return "";
    },
  );
  return { head: head.join("\n"), body, seed };
}
