import { BrowserRouter, Routes, Route } from "react-router-dom";
import MainLayout from "./layout/MainLayout";
import Home from "./pages/Home";
import AnimeDetail from "./pages/AnimeDetail";
import EpisodePage from "./pages/EpisodePage";
import WatchPage from "./pages/WatchPage";
import GenrePage from "./pages/GenrePage";
import StudioAnimePage from "./pages/StudioAnimePage";
import { useEffect } from "react";
import { getAnonymousUser } from "./services/anonymousUser";
import { useState } from "react";
import Community from "./pages/Community";
import Wishlist from "./pages/Wishlist";

function App() {
  const [user, setUser] = useState<{ id: string; username: string } | null>(
    null,
  );

  useEffect(() => {
    const userInfo = getAnonymousUser();
    setUser(userInfo);
    console.log("User ", user);
  }, []);
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/anime/:slug" element={<AnimeDetail />} />
          <Route path="/anime/:slug/episodes" element={<EpisodePage />} />
          <Route
            path="/anime/:slug/episodes/:episodeId"
            element={<WatchPage />}
          />
          <Route path="/genre/:genre" element={<GenrePage />} />
          <Route path="/studio/:studio" element={<StudioAnimePage />} />
          <Route path="/community" element={<Community />} />
          <Route path="/wishlist" element={<Wishlist />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
