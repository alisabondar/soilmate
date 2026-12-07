import type { Metadata } from "next";
import Link from "next/link";
import AlbumShelf from "../components/albums/AlbumShelf";
import DownloadBackupButton from "../components/albums/BackupBar";
import NavAlbumsLink from "../components/albums/NavAlbumsLink";
import LevelBadge from "../components/progress/LevelBadge";
import "../home.css";

export const metadata: Metadata = { title: "Your albums · SoilMate" };

/** Every garden saved on this device, with a backup download. */
export default function AlbumsPage() {
  return (
    <div className="landing-page home-album albums-page">
      <nav>
        <div className="container nav-inner">
          <Link className="logo" href="/" aria-label="SoilMate home">
            SoilMate
          </Link>
          <div className="nav-links">
            <LevelBadge />
            <NavAlbumsLink />
            <Link href="/planner" className="btn">
              Start planning
            </Link>
          </div>
        </div>
      </nav>

      <main className="container albums-main">
        <AlbumShelf showEmpty action={<DownloadBackupButton />} />
      </main>

      <footer>© 2026 SoilMate - Grow beautifully.</footer>
    </div>
  );
}
