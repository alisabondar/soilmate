import type { ReactNode } from "react";
import NavAlbumsLink from "../albums/NavAlbumsLink";
import "./site.css";

/** On phones the top bar has no room for links, so the footer has them. */
export default function SiteFooter({ themeSwitch }: { themeSwitch?: ReactNode }) {
  return (
    <footer className="site-footer no-print">
      <div className="site-footer-links">
        <NavAlbumsLink />
        {themeSwitch}
      </div>
      <p>© 2026 SoilMate - Grow beautifully.</p>
    </footer>
  );
}
