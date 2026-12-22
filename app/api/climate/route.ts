import { NextResponse } from "next/server";
import { z } from "zod";
import { clientKeyFromRequest, createRateLimiter } from "../../../lib/ai/rate-limit";
import { getClimateContext } from "../../../lib/climate";
import { climateEnabled } from "../../../lib/runtime-flags";
import { parseRequest, zipCode } from "../../../lib/schemas/requests";

const climateRequest = z.object({ zipCode });
const perClient = createRateLimiter({ limit: 30, windowMs: 60 * 60 * 1000 });

/** Today's climate for a ZIP, so a saved plan can show a current frost warning. */
export async function POST(request: Request) {
  const payload: unknown = await request.json().catch(() => null);
  const parsed = parseRequest(climateRequest, payload);
  if (parsed.error !== undefined) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  if (!climateEnabled() || !perClient.check(clientKeyFromRequest(request)).allowed) {
    return NextResponse.json({ climate: null });
  }
  return NextResponse.json({ climate: await getClimateContext(parsed.data.zipCode) });
}
