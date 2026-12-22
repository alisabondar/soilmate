/** Serves the built Storybook for the tests. */
import { join, normalize } from "node:path";

const root = join(import.meta.dir, "../storybook-static");

Bun.serve({
  port: 6106,
  async fetch(request) {
    const path = normalize(decodeURIComponent(new URL(request.url).pathname));
    const file = Bun.file(join(root, path.endsWith("/") ? `${path}index.html` : path));
    return (await file.exists()) ? new Response(file) : new Response("Not found", { status: 404 });
  },
});
