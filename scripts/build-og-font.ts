import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import ts from "typescript";

import jobs from "../src/data/jobs-index.json" with { type: "json" };
import {
  getImpactLabel,
  HIGH_IMPACT_MIN,
  MODERATE_IMPACT_MIN,
  SUMMARY_BASIS_NOTE,
  TASK_BLOCK_FOOTNOTE,
  VERY_HIGH_IMPACT_MIN,
} from "../src/lib/impact-label.ts";
import { SITE_NAME } from "../src/lib/site.ts";

const requirePackage = createRequire(import.meta.url);
const subsetFont: (
  source: Buffer,
  text: string,
  options: { targetFormat: "sfnt" },
) => Promise<Buffer> = requirePackage("subset-font");

// Use the same HarfBuzz dependency as subset-font to inspect each font's cmap.
const requireFromSubset = createRequire(requirePackage.resolve("subset-font"));
const { Blob, Face }: typeof import("harfbuzzjs") = await import(
  pathToFileURL(requireFromSubset.resolve("harfbuzzjs")).href
);

const root = new URL("../", import.meta.url);
const output = new URL("assets/og/", root);
const weights = ["Regular", "Bold"];
const fontBudget = 500_000;
const check = process.argv.includes("--check");

async function imageCopy(path: string) {
  const source = ts.createSourceFile(
    path,
    await readFile(new URL(path, root), "utf8"),
    ts.ScriptTarget.Latest,
  );
  const copy: string[] = [];
  function visit(node: ts.Node) {
    if (ts.isJsxText(node)) copy.push(node.text.trim());
    ts.forEachChild(node, visit);
  }
  visit(source);
  return copy.join(" ");
}

function assertCoverage(font: Buffer, path: URL, characters: string[]) {
  const covered = new Set(new Face(new Blob(font), 0).collectUnicodes());
  const missing = characters.filter(
    (char) => !covered.has(char.codePointAt(0)!),
  );
  if (missing.length > 0) {
    const hint = check ? " Run npm run og:font to update the subsets." : "";
    throw new Error(
      `${path.pathname} is missing glyphs for ${JSON.stringify(missing)}.${hint}`,
    );
  }
}

async function main() {
  const labels = [
    0,
    MODERATE_IMPACT_MIN,
    HIGH_IMPACT_MIN,
    VERY_HIGH_IMPACT_MIN,
  ].map((score) => getImpactLabel(score).label);
  const text = [
    ...jobs.map(({ name }) => name),
    ...labels,
    SUMMARY_BASIS_NOTE,
    TASK_BLOCK_FOOTNOTE,
    SITE_NAME,
    await imageCopy("src/app/opengraph-image.tsx"),
    await imageCopy("src/app/vs/[pair]/opengraph-image.tsx"),
    "0123456789.·: ",
  ].join(" ");
  const characters = [...new Set(text)].sort();

  const fonts = await Promise.all(
    weights.map(async (weight) => {
      const path = new URL(`pretendard-og-${weight.toLowerCase()}.otf`, output);
      if (check) {
        const data = await readFile(path);
        assertCoverage(data, path, characters);
        return { path, data };
      }
      const source = new URL(`.og-src/Pretendard-${weight}.otf`, root);
      const original = await readFile(source);
      assertCoverage(original, source, characters);
      const data = await subsetFont(original, characters.join(""), {
        targetFormat: "sfnt",
      });
      assertCoverage(data, path, characters);
      return { path, data };
    }),
  );

  const total = fonts.reduce((sum, { data }) => sum + data.length, 0);
  if (total >= fontBudget) {
    throw new Error(
      `OG fonts total ${total} bytes. Expected less than ${fontBudget}.`,
    );
  }

  if (!check) {
    await mkdir(output, { recursive: true });
    await Promise.all(fonts.map(({ path, data }) => writeFile(path, data)));
    await copyFile(
      new URL("src/app/fonts/pretendard/LICENSE.txt", root),
      new URL("LICENSE.txt", output),
    );
  }
  for (const { path, data } of fonts) {
    console.log(`${path.pathname.split("/").at(-1)}: ${data.length} bytes`);
  }
}

try {
  await main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
