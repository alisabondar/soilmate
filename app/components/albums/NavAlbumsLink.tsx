"use client";

import Link from "next/link";
import { useSavedAlbums } from "./store";

/** "Your albums (3)", for the top bar and the footer. */
export default function NavAlbumsLink() {
  const albums = useSavedAlbums();
  return (
    <Link href="/albums">
      Your albums{albums.length ? <> <span className="px">({albums.length})</span></> : null}
    </Link>
  );
}
