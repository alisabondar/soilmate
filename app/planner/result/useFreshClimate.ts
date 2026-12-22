"use client";

import { useEffect, useState } from "react";
import type { ClimateContext } from "../../../lib/types";

/** A forecast younger than this is current enough (the server caches climate just as long). */
const FRESH_MS = 6 * 60 * 60 * 1000;

/** Looks the ZIP's climate up again when a plan is reopened later; null until (or unless) it arrives. */
export function useFreshClimate(zipCode: string | undefined, plannedAt: string | undefined): ClimateContext | null {
  const [climate, setClimate] = useState<ClimateContext | null>(null);
  useEffect(() => {
    setClimate(null);
    if (!zipCode || !plannedAt || Date.now() - Date.parse(plannedAt) < FRESH_MS) {
      return;
    }
    const request = new AbortController();
    fetch("/api/climate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ zipCode }),
      signal: request.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { climate?: ClimateContext | null } | null) => setClimate(body?.climate ?? null))
      .catch(() => {
        // Offline or cancelled: the plan's own frost dates still work.
      });
    return () => request.abort();
  }, [zipCode, plannedAt]);
  return climate;
}
