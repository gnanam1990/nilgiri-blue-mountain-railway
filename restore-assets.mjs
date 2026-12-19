// The downloadable archive keeps one copy of each asset, in the ready-to-host
// site. Restore the Vite public tree once before local development or a rebuild.
import { cpSync, existsSync } from "node:fs";
const root = new URL("./", import.meta.url);
const files = [
  "people",
  "fonts",
  "pbr",
  "flora",
  "sky",
  "title.jpg",
  "masonry.webp",
  "steam.webp",
  "sky.hdr",
];
for (const name of files) {
  const target = new URL("public/" + name, root);
  if (!existsSync(target))
    cpSync(new URL("dist/" + name, root), target, { recursive: true });
}
