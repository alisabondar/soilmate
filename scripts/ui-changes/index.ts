/**
 * bun run ui:changes    Fails if the component library changed since its last release and no changelog note
 *                       is waiting in .changeset. It can't tell whether that note covers every change.
 */
import { join } from "node:path";
import { $ } from "bun";
import { missingNote } from "./missing-note";

$.cwd(join(import.meta.dir, "../.."));

const { version } = await $`cat packages/ui/package.json`.json();
const lines = (text: string) => text.split("\n").filter(Boolean);
// Quoted through ${}, or Bun's shell would look for files matching the * itself.
const [lastTag = null] = lines(await $`git tag --merged HEAD --sort=-v:refname --list ${"@soilmate/ui@*"}`.text());
const changed = lastTag ? lines(await $`git diff --name-only ${lastTag}`.text()) : [];
const notes = lines(await $`git ls-files --cached --others --exclude-standard ${".changeset/*.md"}`.text());

const missing = missingNote({ version, lastTag, changed, notes });
if (missing.length) {
  console.error(`The library changed since ${lastTag}:\n${missing.map((path) => `- ${path}`).join("\n")}\nAdd a note with: bunx changeset`);
  process.exit(1);
}
console.log(lastTag ? `Every library change since ${lastTag} has a note.` : "No release yet, so no notes are needed.");
