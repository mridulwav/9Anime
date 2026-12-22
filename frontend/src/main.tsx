import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import {
  QueryClient,
  QueryClientProvider,
  hydrate,
} from "@tanstack/react-query";
import { ApiError } from "./services/ApiClient";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/outfit";
import "./index.css";
import "./styles/pages.css";
import "./styles/mobile.css";
import App from "./App";

const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 120000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: (n, error) =>
        n < 1 && (!(error instanceof ApiError) || error.status >= 500),
    },
  },
});
const root = document.getElementById("root")!;
const seed = document.getElementById("page-data");
const initial = seed?.textContent ? JSON.parse(seed.textContent) : null;
const app = (
  <StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>
);
if (
  initial &&
  initial.path === (location.pathname.replace(/\/+$/, "") || "/") &&
  !location.search
) {
  hydrate(client, initial.cache);
  hydrateRoot(root, app);
} else {
  document
    .querySelectorAll("[data-prerender]")
    .forEach((node) => node.remove());
  createRoot(root).render(app);
}
