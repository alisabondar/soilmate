/** What "Show code" gives on the docs page: code to copy into the app, not the story's own workings. */
export const code = (sample: string) => ({ docs: { source: { code: sample.trim() } } });
