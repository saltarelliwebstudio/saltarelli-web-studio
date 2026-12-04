#!/usr/bin/env node
/**
 * Writes public/events/<slug>.ics for every ONLINE event in src/lib/events.ts
 * (the file the confirmation email's "Apple / Outlook" link points to), from
 * the same buildIcs() the thank-you page uses, so the two never drift.
 *
 *   node scripts/build-ics.mjs          write the files
 *   node scripts/build-ics.mjs --check  exit 1 if a committed file is stale (CI / pre-deploy)
 *
 * Bundles the two TS files with esbuild (ships with Vite) into memory.
 */
import { build } from "esbuild";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = await build({
  stdin: {
    contents: `export { EVENTS } from "./src/lib/events.ts"; export { buildIcs, icsPath } from "./src/lib/calendar.ts";`,
    resolveDir: root,
    loader: "ts",
  },
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
});
const mod = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString("base64")}`);

const check = process.argv.includes("--check");
let stale = 0;
for (const ev of mod.EVENTS.filter((e) => e.online)) {
  const file = join(root, "public", mod.icsPath(ev));
  const ics = mod.buildIcs(ev);
  const same = existsSync(file) && readFileSync(file, "utf8") === ics;
  if (check) {
    if (!same) { console.error(`✖ stale: ${file} (run node scripts/build-ics.mjs)`); stale++; }
    else console.log(`✔ ${file}`);
    continue;
  }
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, ics);
  console.log(`${same ? "unchanged" : "wrote"} ${file}`);
}
process.exit(stale ? 1 : 0);
