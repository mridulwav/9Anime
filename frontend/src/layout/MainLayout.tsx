import { Outlet, Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Navbar, { Logo } from "../components/shared/Navbar";
import Discord from "../components/home/Discord";
import Reddit from "../components/home/Reddit";
import Telegram from "../components/home/Telegram";
export default function MainLayout() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Navbar key={location.key} />
      <main id="main">
        <Outlet />
      </main>
      <footer>
        <div className="wrap foot">
          <Logo />
          <Link to="/browse">Browse</Link>
          <Link to="/community">Community</Link>
          <Link to="/news">News</Link>
          <Link to="/library">My library</Link>
          <div className="social">
            <Discord />
            <Telegram />
            <Reddit />
          </div>
        </div>
      </footer>
    </>
  );
}
