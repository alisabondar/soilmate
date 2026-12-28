"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { Button, Card } from "@soilmate/ui";
import PixelSprite from "../PixelSprite";
import type { SavedAlbum } from "../../../lib/saved-albums";
import { deleteAlbum, openAlbum, putBackAlbum, useSavedAlbums } from "./store";
import MonthJobs from "./MonthJobs";
import "./albums.css";
import "./albums.art.css";

interface AlbumShelfProps {
  /** A control at the right end of the heading row, e.g. "Download backup". */
  action?: ReactNode;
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

/** The sheet the albums sit on, under the page's heading. */
function Shelf({ action, className = "", children }: AlbumShelfProps & { className?: string; children: ReactNode }) {
  return (
    <Card variant="sheet" asChild>
      <section className={`album-shelf no-print ${className}`.trim()} aria-labelledby="album-shelf-title">
        <div className="album-shelf-head">
          <h1 id="album-shelf-title" className="album-shelf-heading">Your albums</h1>
          {action}
        </div>
        {children}
      </section>
    </Card>
  );
}

/** Every plan saved on this device. */
export default function AlbumShelf({ action }: AlbumShelfProps) {
  const albums = useSavedAlbums();
  // Albums load from storage after the first render; wait for that so the empty shelf doesn't flash.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => setLoaded(true), []);
  // Albums removed on this visit, latest last: each can be put back until the page is left.
  const [removed, setRemoved] = useState<SavedAlbum[]>([]);
  const lastRemoved = removed.at(-1);
  const undoRef = useRef<HTMLButtonElement>(null);
  const [returnedId, setReturnedId] = useState<string>();
  const returnedRef = useRef<HTMLButtonElement>(null);
  // The pressed button is gone, so focus moves on: from Remove to the way back, from the last Undo to its album.
  useEffect(() => {
    (lastRemoved ? undoRef : returnedRef).current?.focus();
  }, [lastRemoved]);
  if (!albums.length && !lastRemoved) {
    return loaded ? (
      <Shelf className="album-shelf-empty">
        <p>No albums yet. Every garden you plan is saved here on this device.</p>
      </Shelf>
    ) : null;
  }
  return (
    <Shelf action={action}>
      {lastRemoved ? (
        <p className="album-shelf-undo">
          <span role="status">Removed {albumDetails(lastRemoved).plants}.</span>
          <Button
            ref={undoRef}
            variant="text"
            tone="danger"
            onClick={() => {
              putBackAlbum(lastRemoved);
              setReturnedId(lastRemoved.id);
              setRemoved((list) => list.slice(0, -1));
            }}
          >
            Undo
          </Button>
        </p>
      ) : null}
      <ul className="album-shelf-list">
        {albums.map((album) => {
          const details = albumDetails(album);
          return (
            <Card key={album.id} variant="item" asChild>
              <li className="album-shelf-item">
                <button
                  ref={album.id === returnedId ? returnedRef : undefined}
                  type="button"
                  className="album-shelf-open"
                  onClick={() => openAlbum(album)}
                >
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
                <MonthJobs result={album.result} />
                <Button
                  variant="text"
                  size="sm"
                  className="album-shelf-remove"
                  onClick={() => {
                    setRemoved((list) => [...list, album]);
                    deleteAlbum(album.id);
                  }}
                  aria-label={`Remove album ${details.plants}`}
                >
                  Remove
                </Button>
              </li>
            </Card>
          );
        })}
      </ul>
    </Shelf>
  );
}
