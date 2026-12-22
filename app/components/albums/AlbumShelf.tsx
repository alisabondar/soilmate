"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import PixelSprite from "../PixelSprite";
import type { SavedAlbum } from "../../../lib/saved-albums";
import { deleteAlbum, openAlbum, putBackAlbum, useSavedAlbums } from "./store";
import "./albums.css";

interface AlbumShelfProps {
  /** Hide the album that's open right now (on the results page). */
  currentId?: string;
  heading?: string;
  /** A control at the right end of the heading row, e.g. "Download backup". */
  action?: ReactNode;
  /** With no albums, show a short empty shelf instead of nothing (the home page). */
  showEmpty?: boolean;
}

function formatSaved(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const AREA_SETUP: Record<string, string> = {
  raised_beds: "Raised beds",
  in_ground: "In-ground",
  containers: "Containers",
};

/**
 * What tells one album from another: its plants ("Tomato, Bush Bean +2 more"), where and how big
 * ("80205 · Raised beds · 8×4 ft"), and the kinds picked ("Vegetables · Herbs").
 */
function albumDetails(album: SavedAlbum) {
  const { plan, plannerInput, selectedPlants } = album.result;
  const names = [...new Set((plan?.layout.plants ?? []).map((plant) => plant.name))];
  const plants = names.length
    ? names.length > 3
      ? `${names.slice(0, 3).join(", ")} +${names.length - 3} more`
      : names.join(", ")
    : album.title;
  const beds = plan?.layout.beds ?? [];
  const sizes = [...new Set(beds.map((bed) => `${bed.width}×${bed.height}`))];
  const setup = AREA_SETUP[plan?.recommendedGardenType ?? plannerInput?.gardenType ?? ""] ?? "";
  const meta = [
    plannerInput?.zipCode,
    setup,
    sizes.length ? `${sizes.slice(0, 2).join(", ")}${sizes.length > 2 ? "…" : ""} ft` : "",
  ].filter(Boolean).join(" · ");
  return {
    plants,
    meta,
    kinds: (selectedPlants ?? plannerInput?.selectedPlants ?? []).join(" · "),
    sprites: (names.length ? names : ["Basil"]).slice(0, 3),
  };
}

/** Saved plans on this device; renders nothing until there is at least one, unless `showEmpty`. */
export default function AlbumShelf({ currentId, heading = "Your albums", showEmpty = false, action }: AlbumShelfProps) {
  const albums = useSavedAlbums().filter((album) => album.id !== currentId);
  // Albums load from storage after the first render; wait for that so the empty shelf doesn't flash.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(true), []);
  // Albums removed on this visit, latest last: each can be put back until the page is left.
  const [removed, setRemoved] = useState<SavedAlbum[]>([]);
  const lastRemoved = removed.at(-1);
  const undoRef = useRef<HTMLButtonElement>(null);
  // The pressed Remove button is gone, so focus moves to the way back.
  useEffect(() => {
    if (lastRemoved) undoRef.current?.focus();
  }, [lastRemoved]);
  if (!albums.length && !lastRemoved) {
    return showEmpty && loaded ? (
      <section className="album-shelf album-shelf-empty no-print" aria-labelledby="album-shelf-title">
        <div className="album-shelf-head">
          <h2 id="album-shelf-title">{heading}</h2>
        </div>
        <p>No albums yet. Every garden you plan is saved here on this device.</p>
      </section>
    ) : null;
  }
  return (
    <section className="album-shelf no-print" aria-labelledby="album-shelf-title">
      <div className="album-shelf-head">
        <h2 id="album-shelf-title">{heading}</h2>
        {action}
      </div>
      {lastRemoved ? (
        <p className="album-shelf-undo">
          <span role="status">Removed {albumDetails(lastRemoved).plants}.</span>
          <button
            ref={undoRef}
            type="button"
            onClick={() => {
              putBackAlbum(lastRemoved);
              setRemoved((list) => list.slice(0, -1));
            }}
          >
            Undo
          </button>
        </p>
      ) : null}
      <ul>
        {albums.map((album) => {
          const details = albumDetails(album);
          return (
            <li key={album.id} className="album-shelf-item">
              <button type="button" className="album-shelf-open" onClick={() => openAlbum(album)}>
                <span className="album-shelf-art" aria-hidden="true">
                  {details.sprites.map((name) => (
                    <PixelSprite key={name} plantName={name} scale={2} motion="still" />
                  ))}
                </span>
                <span className="album-shelf-title">{details.plants}</span>
                <span className="album-shelf-meta">{details.meta}</span>
                {details.kinds ? <span className="album-shelf-kinds">{details.kinds}</span> : null}
                <span className="album-shelf-date">Saved {formatSaved(album.savedAt)}</span>
              </button>
              <button
                type="button"
                className="album-shelf-remove"
                onClick={() => {
                  setRemoved((list) => [...list, album]);
                  deleteAlbum(album.id);
                }}
                aria-label={`Remove album ${details.plants}`}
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
