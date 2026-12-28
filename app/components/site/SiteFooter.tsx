import NavAlbumsLink from "../albums/NavAlbumsLink";
import ThemeSwitch from "./ThemeSwitch";
import "./site.css";

/** On phones the top bar has no room for links or the theme switch, so the footer has them. */
export default function SiteFooter() {
  return (
    <footer className="site-footer no-print">
      <div className="site-footer-links">
        <NavAlbumsLink />
        <ThemeSwitch />
      </div>
      <p>© 2026 SoilMate - Grow beautifully.</p>
    </footer>
  );
}
