"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarRange, LayoutGrid } from "lucide-react";
import { Button, Input, SegmentedControl, Select, Tabs } from "@soilmate/ui";
import { startingAmountLabel } from "../../lib/plan/shopping";
import { layoutTableRows } from "../../lib/plan/view";
import { zoneCapacity } from "../../lib/plan/fill";
import { resizeZone } from "../../lib/plan/resize-zone";
import { layoutToSvgModel } from "../../lib/garden-layout";
import type { FollowUpOption } from "../../lib/season";
import { MAX_PLANT_QUANTITY } from "../../lib/planner-config";
import type { AlternativesByBed, ClimateContext, Layout, Plant } from "../../lib/types";
import GardenDiorama from "./GardenDiorama";
import UndoButton, { type UndoAction } from "./UndoButton";
import ZoneCards from "./ZoneCards";

const VIEWS = [
  { value: "season", label: "Season", icon: <CalendarRange size={16} aria-hidden="true" /> },
  { value: "layout", label: "Layout", icon: <LayoutGrid size={16} aria-hidden="true" /> },
] as const;

interface BedEditorProps {
  layout: Layout;
  alternatives?: AlternativesByBed | null;
  onLayoutChange?: (layout: Layout) => void;
  onSwapPlant?: (plantId: string, plantName: string) => void;
  onSwapZones?: (firstId: string, secondId: string) => void;
  /** Takes back the latest change to the plants. */
  undo?: UndoAction;
  /** Called when a zone is clicked, e.g. to jump to the plant's guide entry. */
  onZoneSelect?: (plant: Plant) => void;
  /** Fold the editing controls behind an "Edit plant groups" toggle. */
  collapsible?: boolean;
  /** Frost dates for the season view; typical dates are used without them. */
  climate?: ClimateContext | null;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

function newPlantId() {
  return `plant-${crypto.randomUUID()}`;
}

// Manual edits release a bed's locked zone shares so quantities rebalance its space again.
function releaseZoneShares(next: Layout, bedId: string) {
  next.plants.forEach((item) => {
    if (item.bedId === bedId) {
      delete item.areaShare;
    }
  });
}

/**
 * The pixel garden plus its editing controls: swap a group's plant, change how many
 * plants a group has, add a group, drag zones to swap them, or view the layout as a table.
 */
export default function BedEditor({
  layout,
  alternatives = null,
  onLayoutChange,
  onSwapPlant,
  onSwapZones,
  undo,
  onZoneSelect,
  collapsible = false,
  climate = null,
}: BedEditorProps) {
  // "season": the 3/4 garden with a month scrubber; "layout": the flat plan for drag-to-swap.
  const [view, setView] = useState<"season" | "layout">("season");
  const [localLayout, setLocalLayout] = useState(() => clone(layout));
  const [templateCatalog, setTemplateCatalog] = useState(() => clone(layout.plants || []));
  const [newPlantName, setNewPlantName] = useState(layout.plants?.[0]?.name || "");
  const [newPlantBedId, setNewPlantBedId] = useState(layout.beds?.[0]?.id || "");
  const [newPlantQuantity, setNewPlantQuantity] = useState(1);
  const latestLayoutRef = useRef(localLayout);

  useEffect(() => {
    const cloned = clone(layout);
    latestLayoutRef.current = cloned;
    setLocalLayout(cloned);
    setTemplateCatalog((previous) => {
      const byName = new Map(previous.map((plant) => [plant.name.toLowerCase(), plant]));
      (layout.plants || []).forEach((plant) => {
        if (!byName.has(plant.name.toLowerCase())) {
          byName.set(plant.name.toLowerCase(), clone(plant));
        }
      });
      return [...byName.values()];
    });
    setNewPlantName((previous) => previous || layout.plants?.[0]?.name || "");
    setNewPlantBedId((previous) =>
      layout.beds?.some((bed) => bed.id === previous) ? previous : layout.beds?.[0]?.id || "",
    );
  }, [layout]);

  const tableRows = useMemo(() => layoutTableRows(localLayout), [localLayout]);
  const templateOptions = useMemo(
    () => templateCatalog.map((plant) => ({ value: plant.name, label: plant.name })),
    [templateCatalog],
  );
  const bedOptions = useMemo(
    () => localLayout.beds.map((bed) => ({ value: bed.id, label: bed.name })),
    [localLayout.beds],
  );

  function commitLayout(nextLayout: Layout) {
    latestLayoutRef.current = nextLayout;
    setLocalLayout(nextLayout);
    onLayoutChange?.(nextLayout);
  }

  /** Puts a follow-up crop in a plant group's zone (or clears it), filled to the zone's capacity. */
  function setFollowUp(plantId: string, option: FollowUpOption | null) {
    const next = clone(latestLayoutRef.current);
    const plant = next.plants.find((item) => item.id === plantId);
    if (!plant) {
      return;
    }
    if (!option) {
      delete plant.followUp;
    } else {
      const patch = layoutToSvgModel(next, 1, 0).plantPatches.find((item) => item.plantId === plantId);
      const shape = next.beds.find((bed) => bed.id === plant.bedId)?.shape;
      const quantity = patch ? zoneCapacity(patch.width, patch.height, option.spacingInches, shape) : 1;
      plant.followUp = { name: option.name, spacingInches: option.spacingInches, quantity };
    }
    commitLayout(next);
  }

  function setSeedsSaved(plantId: string, saved: boolean) {
    const next = clone(latestLayoutRef.current);
    const plant = next.plants.find((item) => item.id === plantId);
    if (plant) {
      plant.seedsSaved = saved || undefined;
      commitLayout(next);
    }
  }

  function adjustPlantQuantity(plantId: string, amount: number) {
    const next = clone(latestLayoutRef.current);
    const plant = next.plants.find((item) => item.id === plantId);
    if (!plant) {
      return;
    }
    releaseZoneShares(next, plant.bedId);
    const quantity = Math.min(MAX_PLANT_QUANTITY, (Number(plant.quantity) || 1) + amount);
    if (quantity <= 0) {
      next.plants = next.plants.filter((item) => item.id !== plantId);
    } else {
      plant.quantity = quantity;
    }
    commitLayout(next);
  }

  function setPlantQuantity(plantId: string, quantity: number) {
    const plant = latestLayoutRef.current.plants.find((item) => item.id === plantId);
    if (plant) adjustPlantQuantity(plantId, Math.round(quantity) - (Number(plant.quantity) || 1));
  }

  function setZoneArea(plantId: string, squareFeet: number) {
    commitLayout(resizeZone(latestLayoutRef.current, plantId, squareFeet));
  }

  function addPlantGroup() {
    const template = templateCatalog.find((plant) => plant.name === newPlantName);
    const bed = localLayout.beds.find((item) => item.id === newPlantBedId);
    if (!template || !bed) {
      return;
    }
    const next = clone(latestLayoutRef.current);
    releaseZoneShares(next, bed.id);
    const existing = next.plants.find((plant) => plant.name === newPlantName && plant.bedId === newPlantBedId);
    const quantity = Math.max(1, Math.min(MAX_PLANT_QUANTITY, Math.floor(Number(newPlantQuantity) || 1)));
    if (existing) {
      existing.quantity = Math.min(MAX_PLANT_QUANTITY, (Number(existing.quantity) || 1) + quantity);
    } else {
      next.plants.push({
        ...clone(template),
        id: newPlantId(),
        bedId: bed.id,
        x: Math.round((bed.x + bed.width / 2) * 100) / 100,
        y: Math.round((bed.y + bed.height / 2) * 100) / 100,
        quantity,
        placementReason: `Added to ${bed.name} by the gardener.`,
      });
    }
    commitLayout(next);
  }

  // The two views are separate panels, each with this switch in its corner, so changing the view
  // replaces the switch: put the focus back on it.
  const editorRef = useRef<HTMLDivElement | null>(null);
  const focusViewSwitch = useCallback(
    () => editorRef.current?.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]')?.focus(),
    [],
  );
  const [switched, setSwitched] = useState(false);
  useEffect(() => {
    if (switched) focusViewSwitch();
  }, [view, switched, focusViewSwitch]);
  const viewSwitch = (
    <SegmentedControl
      label="Garden view"
      value={view}
      onValueChange={(next) => {
        setView(next);
        setSwitched(true);
      }}
      options={VIEWS}
    />
  );
  const hint = (
    <>
      {`Click a patch for its guide${view === "layout" && onSwapZones ? ", or drag one onto another to swap" : ""}.`}
      <UndoButton undo={undo} inline className="garden-undo" onGone={focusViewSwitch} />
    </>
  );

  return (
    <div ref={editorRef}>
      {view === "season" ? (
        <GardenDiorama
          layout={localLayout}
          climate={climate}
          onZoneSelect={onZoneSelect}
          onFollowUp={onLayoutChange ? setFollowUp : undefined}
          onSeedsSaved={onLayoutChange ? setSeedsSaved : undefined}
          tabsEnd={viewSwitch}
          footer={hint}
        />
      ) : (
        <Tabs.Static title="All beds" end={viewSwitch}>
          <ZoneCards layout={localLayout} onZoneSelect={onZoneSelect} onSwapZones={onSwapZones} />
          <p className="garden-hint no-print">{hint}</p>
        </Tabs.Static>
      )}

      <details className="garden-sketch-editor no-print" open={collapsible ? undefined : true}>
        <summary className="garden-sketch-editor-heading">Edit plant groups</summary>

        {/* One editable table: swap the plant, set how many, or give it more or less room. */}
        <div className="plant-group-scroll">
          {/* The roles are what these elements already are. Some browsers drop them when CSS lays a table out as cards. */}
          <table role="table" className="album-table plant-group-table" aria-label="Plant groups">
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">Area</th>
                <th role="columnheader" scope="col">Plant</th>
                <th role="columnheader" scope="col">Quantity</th>
                <th role="columnheader" scope="col">Spacing</th>
                <th role="columnheader" scope="col">Room</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {tableRows.map((row) => {
                const plant = localLayout.plants.find((item) => item.id === row.id);
                if (!plant) return null;
                const swaps = alternatives?.[plant.bedId] ?? [];
                return (
                  <tr role="row" key={row.id}>
                    <td role="cell">{row.area}</td>
                    <th role="rowheader" scope="row">
                      {swaps.length && onSwapPlant ? (
                        <Select
                          value={plant.name}
                          onValueChange={(name) => {
                            if (name !== plant.name) onSwapPlant(plant.id, name);
                          }}
                          options={[
                            { value: plant.name, label: plant.name },
                            ...swaps
                              .filter((item) => item.name !== plant.name)
                              .map((item) => ({ value: item.name, label: item.name, description: item.reason })),
                          ]}
                          aria-label={`Swap ${plant.name} in ${row.area}`}
                        />
                      ) : (
                        plant.name
                      )}
                    </th>
                    <td role="cell" data-label="Quantity">
                      <NumberCell
                        value={row.quantity}
                        min={0}
                        max={MAX_PLANT_QUANTITY}
                        label={`${plant.name} plants`}
                        onCommit={(value) => setPlantQuantity(plant.id, value)}
                      />
                      <span className="plant-group-hint">{startingAmountLabel(plant.name, row.quantity)}</span>
                    </td>
                    <td role="cell" data-label="Spacing">{row.spacingInches} in</td>
                    <td role="cell" data-label="Room">
                      <NumberCell
                        value={row.squareFeet}
                        min={1}
                        label={`Square feet for ${plant.name}`}
                        suffix="sq ft"
                        onCommit={(value) => setZoneArea(plant.id, value)}
                      />
                      <span className="plant-group-hint">{row.size}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot role="rowgroup">
              {/* Add a group, in the same columns as the groups above it. */}
              <tr role="row">
                <td role="cell">
                  <Select
                    value={newPlantBedId}
                    onValueChange={setNewPlantBedId}
                    options={bedOptions}
                    placeholder="Area"
                    aria-label="Area for the new group"
                  />
                </td>
                <td role="cell">
                  <Select
                    value={newPlantName}
                    onValueChange={setNewPlantName}
                    options={templateOptions}
                    placeholder="Choose a plant"
                    aria-label="Plant for the new group"
                  />
                </td>
                <td role="cell" data-label="Quantity">
                  <NumberCell
                    value={newPlantQuantity}
                    min={1}
                    max={MAX_PLANT_QUANTITY}
                    label="How many in the new group"
                    onCommit={setNewPlantQuantity}
                  />
                </td>
                <td role="cell" colSpan={2}>
                  <Button tone="gold" className="plant-group-add" onClick={addPlantGroup}>+ Add group</Button>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </details>
    </div>
  );
}

/** A number you can type into; it applies on Enter or when you leave the field, and Esc undoes. */
function NumberCell({
  value,
  min,
  max,
  label,
  suffix,
  onCommit,
}: {
  value: number;
  min: number;
  max?: number;
  label: string;
  suffix?: string;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  function commit() {
    const parsed = Math.floor(Number(draft));
    if (!Number.isFinite(parsed) || parsed === value) {
      setDraft(String(value));
      return;
    }
    onCommit(Math.min(max ?? Number.MAX_SAFE_INTEGER, Math.max(min, parsed)));
  }
  return (
    <span className="number-cell">
      <Input
        type="number"
        className="number-cell-input"
        inputMode="numeric"
        min={min}
        max={max}
        value={draft}
        aria-label={label}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") setDraft(String(value));
        }}
      />
      {suffix ? <span>{suffix}</span> : null}
    </span>
  );
}
