import { Link, Routes, Route } from "react-router-dom";
import MainLayout from "./layout/MainLayout";
import Home from "./pages/Home";
import AnimeDetail from "./pages/AnimeDetail";
import EpisodePage from "./pages/EpisodePage";
import Browse from "./pages/Browse";
import Community from "./pages/Community";
import Library from "./pages/Library";
import News, { Story } from "./pages/News";
import Seo from "./components/shared/Seo";

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<Home />} />
        <Route path="anime/:slug" element={<AnimeDetail />} />
        <Route
          path="anime/:slug/episodes/:episodeId?"
          element={<EpisodePage />}
        />
        <Route path="browse" element={<Browse />} />
        <Route path="genre/:genre" element={<Browse />} />
        <Route path="studio/:studio" element={<Browse />} />
        <Route path="community" element={<Community />} />
        <Route path="library" element={<Library />} />
        <Route path="news" element={<News />} />
        <Route path="news/:id" element={<Story />} />
        <Route
          path="*"
          element={
            <div className="wrap page">
              <Seo
                name="Page not found"
                description="Find anime in the catalog."
                hidden
              />
              <p className="eyebrow">404</p>
              <h1>Page not found</h1>
              <Link className="primary" to="/">
                Back home
              </Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
