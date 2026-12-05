// Next.js runs this file in the browser before the app hydrates, so it is the one
// place that runs before any store reads localStorage or sessionStorage.
import { migrateLegacyStorage } from "./lib/storage-keys";

for (const area of ["localStorage", "sessionStorage"] as const) {
  try {
    migrateLegacyStorage(window[area]);
  } catch {
    // Storage disabled (e.g. some private modes): the stores already cope with that.
  }
}
