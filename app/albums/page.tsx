import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@soilmate/ui";
import AlbumShelf from "../components/albums/AlbumShelf";
import DownloadBackupButton from "../components/albums/BackupBar";
import NavAlbumsLink from "../components/albums/NavAlbumsLink";
import SiteFooter from "../components/site/SiteFooter";
import SiteTopBar from "../components/site/SiteTopBar";

export const metadata: Metadata = { title: "Your albums · SoilMate" };

/** Every garden saved on this device, with a backup download. */
export default function AlbumsPage() {
  return (
    <div>
      <SiteTopBar
        links={<NavAlbumsLink />}
        action={<Button asChild><Link href="/planner">Start planning</Link></Button>}
      />

      <main className="container albums-main">
        <AlbumShelf action={<DownloadBackupButton />} />
      </main>

      <SiteFooter />
    </div>
  );
}
