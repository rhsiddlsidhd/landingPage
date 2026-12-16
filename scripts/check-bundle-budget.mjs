// Checks gzip JS sizes of the production build against bundle-budget.json (ADR-0015).
// Run after `next build`.
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { runInNewContext } from "node:vm";
import { gzipSync } from "node:zlib";
import {
  chunkNames,
  findImportChunks,
  isEmptyHtml,
  isJobIndex,
  lazyChunkFailures,
  reachableChunks,
  uncoveredDynamicRoutes,
} from "./bundle-chunks.mjs";

const root = process.cwd();
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const budget = readJson(join(root, "bundle-budget.json"));
const compareToolKB = 60; // ADR-0015
const jobIndexKB = budget.lazyChunkKB; // ADR-0022
const nextDir = join(root, ".next");
const appDir = join(nextDir, "server/app");
const chunkDir = join(nextDir, "static/chunks");

const listFiles = (dir, ext) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith(ext))
    .map((d) => join(d.parentPath, d.name));

const sizes = new Map();
const sources = new Map();
for (const file of listFiles(chunkDir, ".js")) {
  const name = relative(chunkDir, file).replaceAll("\\", "/");
  const content = readFileSync(file);
  sizes.set(name, gzipSync(content, { level: 9 }).length / 1024);
  sources.set(name, content.toString("utf8"));
}

const failures = [];
const firstLoadChunks = new Set();
const skippedRoutes = [];
const measuredRoutes = [];

for (const html of listFiles(appDir, ".html")) {
  const route =
    "/" +
    relative(appDir, html)
      .replaceAll("\\", "/")
      .replace(/^index\.html$|\.html$/, "");
  const content = readFileSync(html, "utf8");
  if (isEmptyHtml(content)) {
    console.log(`skip first load ${route}: empty placeholder HTML`);
    skippedRoutes.push(route);
    continue;
  }
  const chunks = new Set(
    [...content.matchAll(/\/_next\/static\/chunks\/([^"'?\s]+\.js)/g)].map(
      (m) => m[1],
    ),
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
  measuredRoutes.push(route);
  if (!ok) failures.push(route);
}

for (const route of uncoveredDynamicRoutes(skippedRoutes, measuredRoutes)) {
  console.log(`FAIL first load ${route}: no concrete page measured`);
  failures.push(route);
}

if (firstLoadChunks.size === 0)
  throw new Error("no prerendered HTML found; run `next build` first");

for (const failure of lazyChunkFailures(
  sources,
  sizes,
  firstLoadChunks,
  budget.lazyChunkKB,
)) {
  console.log(`FAIL ${failure}`);
  failures.push(failure);
}

function readClientManifest(page) {
  const entry = page.replaceAll("%5F", "_");
  const file = join(appDir, `${entry}_client-reference-manifest.js`);
  const context = {};
  // Next emits executable JS here to share repeated paths and arrays.
  runInNewContext(readFileSync(file, "utf8"), context, {
    filename: file,
    timeout: 1000,
  });
  const manifest = context.__RSC_MANIFEST?.[entry];
  if (!manifest)
    throw new Error(`missing client reference manifest for ${page}`);
  return manifest;
}

function pageEntries(page, build, client) {
  return chunkNames([
    ...build.rootMainFiles,
    ...build.polyfillFiles,
    ...(build.pagesChunkGroupBootstrapParams[page]?.otherChunks ?? []),
    ...Object.values(client.entryJSFiles).flat(),
    ...Object.values(client.clientModules).flatMap(({ chunks }) => chunks),
  ]);
}

function checkImportBudget(label, chunks, limit, importer) {
  if (!chunks?.length) {
    console.log(
      `FAIL ${label}: could not identify dynamic import from ${importer}`,
    );
    failures.push(label);
    return;
  }

  let total = 0;
  for (const chunk of chunks) {
    if (!sizes.has(chunk))
      throw new Error(`${label} references missing chunk ${chunk}`);
    total += sizes.get(chunk);
  }
  const ok = total <= limit;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${label} ${chunks.join(", ")}: ${total.toFixed(1)} KB / ${limit} KB`,
  );
  if (!ok) failures.push(label);
}

// Browser chunks omit module names after minification. These markers survive
// in the compare-tool.tsx placeholder and job-search.ts regex, respectively.
const isCompareTool = (source) =>
  source.includes("직업명, 별칭, 초성으로 검색");
const isJobSearch = (source) => source.includes("/^(?=[a-z]*[ㄱ-ㅎ])[a-z");
const landing = readClientManifest("/page");
const lazyModule =
  landing.clientModules["[project]/src/features/compare/compare-lazy.tsx"];
const toolChunks = findImportChunks(
  chunkNames(lazyModule?.chunks ?? []),
  sources,
  isCompareTool,
);
const indexBundledWithTool = toolChunks?.some((chunk) =>
  isJobIndex(sources.get(chunk) ?? ""),
);
checkImportBudget(
  "compare tool chunk",
  toolChunks,
  compareToolKB,
  "compare-lazy.tsx",
);
if (indexBundledWithTool) {
  console.log(
    "FAIL job index JSON chunk: data is bundled with the compare tool",
  );
  failures.push("job index JSON chunk");
} else {
  checkImportBudget(
    "job index JSON chunk",
    findImportChunks(toolChunks ?? [], sources, isJobIndex),
    jobIndexKB,
    "compare-tool.tsx",
  );
}

const routes = readJson(join(nextDir, "app-path-routes-manifest.json"));
const build = readJson(join(nextDir, "build-manifest.json"));
const landingChunks = reachableChunks(
  pageEntries("/page", build, landing),
  sources,
);
if (!toolChunks?.every((chunk) => landingChunks.has(chunk))) {
  console.log(
    "FAIL /results/* search code: reachability walk cannot see compare tool from /",
  );
  failures.push("/results/* search code");
}

const resultPages = Object.entries(routes).filter(
  ([page, route]) => page.endsWith("/page") && route.startsWith("/results/"),
);
if (resultPages.length === 0) {
  console.log("skip /results/* search code: no /results/* pages in build");
} else {
  if (![...sources.values()].some(isJobSearch)) {
    console.log(
      "FAIL /results/* search code: could not identify the job-search.ts marker",
    );
    failures.push("/results/* search code");
  }
  for (const [page, route] of resultPages) {
    const entries = pageEntries(page, build, readClientManifest(page));
    // The /results walk intentionally includes deferred imports.
    const searchChunks = [...reachableChunks(entries, sources)].filter(
      (chunk) => {
        const source = sources.get(chunk);
        return isCompareTool(source) || isJobSearch(source);
      },
    );
    if (searchChunks.length) {
      console.log(`FAIL search code ${route}: ${searchChunks.join(", ")}`);
      failures.push(`search code ${route}`);
    } else {
      console.log(`ok   search code ${route}`);
    }
  }
}

if (failures.length) {
  console.error(`Bundle budget failed: ${failures.join(", ")}`);
  process.exit(1);
}
console.log("Bundle budget ok");
