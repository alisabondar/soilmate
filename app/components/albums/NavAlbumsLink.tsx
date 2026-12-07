"use client";

import Link from "next/link";
import { useSavedAlbums } from "./store";
import "./albums.css";

/** "Your albums (3)" in the top bar. Always shown, so a new device can reach "Restore from file". */
export default function NavAlbumsLink() {
  const albums = useSavedAlbums();
  return (
    <Link className="nav-albums-link" href="/albums">
      Your albums{albums.length ? <> <span className="px">({albums.length})</span></> : null}
    </Link>
  );
}
