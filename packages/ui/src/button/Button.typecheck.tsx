/** Checked by `bun run typecheck`, never run: looks that weren't designed don't compile. */
import { Button } from "./Button";

export const allowed = [
  <Button key="gold" tone="gold" />,
  <Button key="danger" variant="quiet" tone="danger" />,
];

export const refused = [
  // @ts-expect-error A ghost button is never gold.
  <Button key="ghost" variant="ghost" tone="gold" />,
  // @ts-expect-error The main button is never the delete button.
  <Button key="primary" tone="danger" />,
  // @ts-expect-error A link can't be disabled. Leave it out, or use a button.
  <Button key="link" asChild disabled><a href="#planner">Plan</a></Button>,
  // @ts-expect-error There is no pill shape.
  <Button key="pill" variant="pill" />,
];
