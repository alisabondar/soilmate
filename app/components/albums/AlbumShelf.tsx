"use client";

import { useEffect, useState } from "react";
import PixelSprite from "../PixelSprite";
import { Rosie } from "../Rosie";
import { deleteAlbum, openAlbum, useSavedAlbums } from "./store";
import "./albums.css";

interface AlbumShelfProps {
  /** Hide the album that's open right now (on the results page). */
  currentId?: string;
  heading?: string;
  /** With no albums, show a short empty shelf instead of nothing (the home page). */
  showEmpty?: boolean;
}

function formatSaved(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/** Saved plans on this device; renders nothing until there is at least one, unless `showEmpty`. */
export default function AlbumShelf({ currentId, heading = "Your albums", showEmpty = false }: AlbumShelfProps) {
  const albums = useSavedAlbums().filter((album) => album.id !== currentId);
  // Albums load from storage after the first render; wait for that so the empty shelf doesn't flash.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(true), []);
  if (!albums.length) {
    return showEmpty && loaded ? (
      <section className="album-shelf album-shelf-empty no-print" aria-labelledby="album-shelf-title">
        <h2 id="album-shelf-title">{heading}</h2>
        <p className="rosie-note">
          <Rosie mood="curious" size={64} />
          No albums yet. Every garden you plan is saved here on this device.
        </p>
      </section>
    ) : null;
  }
  return (
    <section className="album-shelf no-print" aria-labelledby="album-shelf-title">
      <h2 id="album-shelf-title">{heading}</h2>
      <ul>
        {albums.map((album) => {
          const firstPlant = album.result.plan?.layout.plants[0]?.name ?? "Basil";
          return (
            <li key={album.id} className="album-shelf-item">
              <button type="button" className="album-shelf-open" onClick={() => openAlbum(album)}>
                <span className="album-shelf-art" aria-hidden="true">
                  <PixelSprite plantName={firstPlant} scale={2} motion="still" />
                </span>
                <span className="album-shelf-title">{album.title}</span>
                <span className="album-shelf-date">Saved {formatSaved(album.savedAt)}</span>
              </button>
              <button
                type="button"
                className="album-shelf-remove"
                onClick={() => deleteAlbum(album.id)}
                aria-label={`Remove album ${album.title}`}
              >
                Remove
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
