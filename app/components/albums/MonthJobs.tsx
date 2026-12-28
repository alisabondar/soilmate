import { useId } from "react";
import { thisMonth } from "../../../lib/this-month";
import type { StoredPlannerResult } from "../../../lib/types";
import JobTag from "../JobTag";

const monthName = (month: number) => new Date(2026, month, 1).toLocaleDateString("en-US", { month: "long" });

/** "June in your garden": what to plant and pick in a saved garden this month. */
export default function MonthJobs({ result }: { result: StoredPlannerResult }) {
  const titleId = useId();
  const { month, plant, pick, growing, plantingStarts } = thisMonth(result);
  if (!plant.length && !pick.length && !growing && plantingStarts === null) {
    return null;
  }
  return (
    <div className="album-month" role="group" aria-labelledby={titleId}>
      <p id={titleId} className="album-month-title">{monthName(month)} in your garden</p>
      {plant.length ? <p><JobTag kind="plant">Plant</JobTag> <span>{plant.join(", ")}</span></p> : null}
      {pick.length ? <p><JobTag kind="pick">Pick</JobTag> <span>{pick.join(", ")}</span></p> : null}
      {!plant.length && !pick.length && growing ? <p>Everything is growing. Water and weed.</p> : null}
      {plantingStarts === null ? null : <p>Nothing to do this month. Planting starts {plantingStarts === month ? "next" : "in"} {monthName(plantingStarts)}.</p>}
    </div>
  );
}
