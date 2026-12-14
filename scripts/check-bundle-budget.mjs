// Checks gzip JS sizes of the production build against bundle-budget.json (ADR-0015).
// Run after `next build`.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";

const root = process.cwd();
const budget = JSON.parse(
  readFileSync(join(root, "bundle-budget.json"), "utf8"),
);
const appDir = join(root, ".next/server/app");
const chunkDir = join(root, ".next/static/chunks");

const listFiles = (dir, ext) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith(ext))
    .map((d) => join(d.parentPath, d.name));

const gzipKB = (file) =>
  gzipSync(readFileSync(file), { level: 9 }).length / 1024;
const sizes = new Map(
  listFiles(chunkDir, ".js").map((f) => [
    relative(chunkDir, f).replaceAll("\\", "/"),
    gzipKB(f),
  ]),
);

const failures = [];
const firstLoadChunks = new Set();

for (const html of listFiles(appDir, ".html")) {
  const route =
    "/" +
    relative(appDir, html)
      .replaceAll("\\", "/")
      .replace(/(index)?\.html$/, "");
  const chunks = new Set(
    [
      ...readFileSync(html, "utf8").matchAll(
        /\/_next\/static\/chunks\/([^"'?\s]+\.js)/g,
      ),
    ].map((m) => m[1]),
  );
  let total = 0;
  for (const c of chunks) {
    if (!sizes.has(c))
      throw new Error(`${route} references missing chunk ${c}`);
    firstLoadChunks.add(c);
    total += sizes.get(c);
  }
  const ok = total <= budget.firstLoadKB;
  console.log(
    `${ok ? "ok  " : "FAIL"} first load ${route}: ${total.toFixed(1)} KB / ${budget.firstLoadKB} KB`,
  );
  if (!ok) failures.push(route);
}

for (const [c, kb] of sizes) {
  if (firstLoadChunks.has(c) || kb <= budget.lazyChunkKB) continue;
  console.log(
    `FAIL lazy chunk ${c}: ${kb.toFixed(1)} KB / ${budget.lazyChunkKB} KB`,
  );
  failures.push(c);
}

if (firstLoadChunks.size === 0)
  throw new Error("no prerendered HTML found; run `next build` first");
if (failures.length) {
  console.error(`Bundle budget exceeded: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("Bundle budget ok");
