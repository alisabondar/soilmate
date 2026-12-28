import type { ReactNode } from "react";
import "./job-tag.art.css";

/** The colored word in front of a garden job: what to plant, what to pick, and what comes after. */
export default function JobTag({ kind, children }: { kind: "plant" | "pick" | "free" | "seeds"; children: ReactNode }) {
  return <span className={`job-tag is-${kind}`} data-surface="day">{children}</span>;
}
