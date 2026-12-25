interface Changes {
  /** The library's version in its package.json. */
  version: string;
  /** The newest release tag, or null before the first release. */
  lastTag: string | null;
  /** Files changed since that tag. */
  changed: string[];
  /** The Markdown files in .changeset. */
  notes: string[];
}

const NOT_SHIPPED = /\.(stories\.tsx|mdx|test\.tsx?|typecheck\.tsx)$/;

/** The library files that changed since the last release with no changelog note waiting. */
export function missingNote({ version, lastTag, changed, notes }: Changes): string[] {
  const released = lastTag === `@soilmate/ui@${version}`;
  if (!released || notes.some((note) => !note.endsWith("/README.md"))) return [];
  return changed.filter((path) => path.startsWith("packages/ui/src/") && !NOT_SHIPPED.test(path));
}
