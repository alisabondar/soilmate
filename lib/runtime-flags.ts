// Test and offline switches. SOILMATE_AI=off disables every AI provider;
// SOILMATE_CLIMATE=off skips the zone, frost, and forecast lookups.
export function aiEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.SOILMATE_AI !== "off";
}

export function climateEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.SOILMATE_CLIMATE !== "off";
}

// SOILMATE_CHAT=off closes the garden helper's AI route (it is open by default).
export function chatEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.SOILMATE_CHAT !== "off";
}
