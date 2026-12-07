"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { layoutToSvgModel } from "../../lib/garden-layout";
import { zoneCapacity } from "../../lib/plan/fill";
import type { Layout, Plant } from "../../lib/types";
import PixelSprite from "./PixelSprite";
import "./zone-cards.css";

interface ZoneCardsProps {
  layout: Layout;
  onZoneSelect?: (plant: Plant) => void;
  onSwapZones?: (firstId: string, secondId: string) => void;
}

const SUN: Record<string, string> = { full_sun: "Full sun", partial_shade: "Part shade", shade: "Shade" };

/** "Full sun", from the bed's label ("Full sun (6+ hours)") or its key ("full_sun"). */
function sunLabel(bed: { sunExposure?: string; sunExposureLabel?: string }): string {
  const label = bed.sunExposureLabel?.replace(/\s*\(.*\)$/, "");
  if (label && !label.includes("_")) return label;
  return SUN[bed.sunExposure ?? ""] ?? SUN[label ?? ""] ?? "";
}

const pct = (value: number) => `${Math.max(0, Math.min(100, value * 100))}%`;

/**
 * The Layout view as a blueprint: each bed drawn to scale, each plant group a zone in its real spot.
 * Click a card for its guide; drag one card onto another to swap them.
 */
export default function ZoneCards({ layout, onZoneSelect, onSwapZones }: ZoneCardsProps) {
  const model = useMemo(() => layoutToSvgModel(layout, 1, 0), [layout]);
  const plants = useMemo(() => new Map(layout.plants.map((plant) => [plant.id, plant])), [layout.plants]);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  return (
    <div className="zone-cards">
      {layout.beds.map((bed) => {
        const patches = model.plantPatches.filter((patch) => patch.bedId === bed.id);
        // Zones sit a little inside the bed's edge, so "first column / first row" is relative to them.
        const minX = Math.min(...patches.map((patch) => patch.x));
        const minY = Math.min(...patches.map((patch) => patch.y));
        // Tall beds would push the page down; cap the drawing's height by its aspect ratio.
        const ratio = bed.width / Math.max(bed.height, 0.5);
        return (
          <figure className="zone-bed" key={bed.id} style={{ "--bed-ratio": ratio } as CSSProperties}>
            <figcaption>
              <b>{bed.name}</b>
              {sunLabel(bed) ? <span> · {sunLabel(bed)}</span> : null}
            </figcaption>
            <div className={`zone-bed-box${bed.shape === "circle" ? " is-circle" : ""}`}>
              {patches.map((patch) => {
                const plant = plants.get(patch.plantId);
                if (!plant) return null;
                const squareFeet = Math.max(1, Math.round(patch.width * patch.height));
                const room = zoneCapacity(patch.width, patch.height, plant.spacingInches, bed.shape);
                return (
                  <button
                    type="button"
                    key={patch.id}
                    className={[
                      "zone-card",
                      // Dashed lines only between zones; the bed's own outline draws the edges.
                      patch.x - minX > 0.01 ? "has-left" : "",
                      patch.y - minY > 0.01 ? "has-top" : "",
                      overId === plant.id && dragId !== plant.id ? "is-over" : "",
                    ].filter(Boolean).join(" ")}
                    style={{
                      left: pct((patch.x - bed.x) / bed.width),
                      top: pct((patch.y - bed.y) / bed.height),
                      width: pct(patch.width / bed.width),
                      height: pct(patch.height / bed.height),
                      "--tag": patch.color.stroke,
                    } as CSSProperties}
                    onClick={() => onZoneSelect?.(plant)}
                    draggable={Boolean(onSwapZones)}
                    onDragStart={(event) => {
                      setDragId(plant.id);
                      event.dataTransfer.setData("text/plain", plant.id);
                      event.dataTransfer.effectAllowed = "move";
                    }}
                    onDragOver={(event) => {
                      if (!dragId) return;
                      event.preventDefault();
                      setOverId(plant.id);
                    }}
                    onDragLeave={() => setOverId((current) => (current === plant.id ? null : current))}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (dragId && dragId !== plant.id) onSwapZones?.(dragId, plant.id);
                      setDragId(null);
                      setOverId(null);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverId(null);
                    }}
                    aria-label={`${plant.name}: ${plant.quantity} plants, ${squareFeet} square feet. Open its guide.`}
                  >
                    <span className="zone-card-art" aria-hidden="true">
                      <PixelSprite plantName={plant.name} scale={3} motion="still" />
                    </span>
                    <span className="zone-card-chip">
                      <b>{plant.name}</b> ×{plant.quantity}
                    </span>
                    <span className="zone-card-area">
                      {squareFeet} sq ft{room > plant.quantity ? ` · fits ${room}` : ""}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="zone-bed-dim" aria-hidden="true">
              <span>{bed.width} × {bed.height} ft</span>
            </div>
          </figure>
        );
      })}
    </div>
  );
}
