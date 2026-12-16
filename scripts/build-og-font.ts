import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

import jobs from "../src/data/jobs-index.json" with { type: "json" };
import { HERO_QUESTION } from "../src/lib/hero-question.ts";
import {
  IMPACT_LABELS,
  SUMMARY_BASIS_NOTE,
  TASK_BLOCK_FOOTNOTE,
} from "../src/lib/impact-label.ts";
import { formatResultTitle } from "../src/lib/pair-title.ts";
import { SITE_NAME } from "../src/lib/site.ts";

const requirePackage = createRequire(import.meta.url);
const subsetFont: (
  source: Buffer,
  text: string,
  options: { targetFormat: "sfnt" },
) => Promise<Buffer> = requirePackage("subset-font");

const root = new URL("../", import.meta.url);
const output = new URL("assets/og/", root);
const weights = ["Regular", "Bold"] as const;
const fontBudget = 500_000;
const check = process.argv.includes("--check");
const sfntChecksum = 0xb1b0afba;

export function collectImageCopy(text: string, path = "opengraph-image.tsx") {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest);
  const copy: string[] = [];
  function visit(node: ts.Node) {
    if (
      ts.isJsxText(node) ||
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      const part = node.text.trim();
      if (part) copy.push(part);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return copy.join(" ");
}

async function readImageCopy() {
  const files: string[] = [];
  for (const directory of ["src/app/", "src/components/og/"]) {
    const folder = fileURLToPath(new URL(directory, root));
    const entries = await readdir(folder, { recursive: true });
    const matches = entries.filter((path) =>
      directory === "src/app/"
        ? basename(path) === "opengraph-image.tsx"
        : path.endsWith(".tsx"),
    );
    files.push(...matches.map((path) => join(folder, path)));
  }
  return Promise.all(
    files.map(async (path) =>
      collectImageCopy(await readFile(path, "utf8"), path),
    ),
  );
}

export function readFontTables(font: Buffer) {
  const tables = new Map<
    string,
    { data: Buffer; offset: number; checksum: number }
  >();
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const entry = 12 + i * 16;
    const tag = font.toString("ascii", entry, entry + 4);
    const checksum = font.readUInt32BE(entry + 4);
    const offset = font.readUInt32BE(entry + 8);
    const length = font.readUInt32BE(entry + 12);
    if (offset % 4 !== 0 || offset + length > font.length) {
      throw new Error(`Invalid sfnt table bounds for ${tag}.`);
    }
    tables.set(tag, {
      data: font.subarray(offset, offset + length),
      offset,
      checksum,
    });
  }
  return tables;
}

function readTable(font: Buffer, tag: string) {
  const table = readFontTables(font).get(tag);
  if (!table) throw new Error(`Font is missing the ${tag} table.`);
  return table.data;
}

// Inspect the Unicode cmap directly. Font subsetting handles its own HarfBuzz objects.
function hasGlyph(cmap: Buffer, codePoint: number) {
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const record = 4 + i * 8;
    const platform = cmap.readUInt16BE(record);
    const encoding = cmap.readUInt16BE(record + 2);
    if (
      platform !== 0 &&
      !(platform === 3 && (encoding === 1 || encoding === 10))
    ) {
      continue;
    }
    const subtable = cmap.subarray(cmap.readUInt32BE(record + 4));
    const format = subtable.readUInt16BE(0);
    if (format === 12) {
      for (let j = 0; j < subtable.readUInt32BE(12); j++) {
        const group = 16 + 12 * j;
        const first = subtable.readUInt32BE(group);
        if (codePoint < first) break;
        if (codePoint <= subtable.readUInt32BE(group + 4)) {
          if (subtable.readUInt32BE(group + 8) + codePoint - first !== 0)
            return true;
          break;
        }
      }
    } else if (format === 4 && codePoint < 0xffff) {
      const count = subtable.readUInt16BE(6) / 2;
      for (let j = 0; j < count; j++) {
        const end = subtable.readUInt16BE(14 + 2 * j);
        if (codePoint > end) continue;
        const start = subtable.readUInt16BE(16 + 2 * (count + j));
        if (codePoint < start) break;
        const delta = subtable.readUInt16BE(16 + 2 * (2 * count + j));
        const range = 16 + 2 * (3 * count + j);
        const offset = subtable.readUInt16BE(range);
        const glyph =
          offset === 0
            ? codePoint
            : subtable.readUInt16BE(range + offset + 2 * (codePoint - start));
        if ((offset === 0 || glyph !== 0) && ((glyph + delta) & 0xffff) !== 0)
          return true;
        break;
      }
    }
  }
  return false;
}

function assertCoverage(font: Buffer, path: URL, characters: string[]) {
  const cmap = readTable(font, "cmap");
  const missing = characters.filter(
    (char) => !hasGlyph(cmap, char.codePointAt(0)!),
  );
  if (missing.length > 0) {
    const hint = check ? " Run npm run og:font to update the subsets." : "";
    throw new Error(
      `${path.pathname} is missing glyphs for ${JSON.stringify(missing)}.${hint}`,
    );
  }
}

type NameRecord = {
  platform: number;
  encoding: number;
  language: number;
  id: number;
  data: Buffer;
};

export function readNameRecords(font: Buffer): NameRecord[] {
  const table = readTable(font, "name");
  if (table.readUInt16BE(0) !== 0)
    throw new Error("Expected a format 0 name table.");
  const storage = table.readUInt16BE(4);
  return Array.from({ length: table.readUInt16BE(2) }, (_, i) => {
    const entry = 6 + i * 12;
    const start = storage + table.readUInt16BE(entry + 10);
    return {
      platform: table.readUInt16BE(entry),
      encoding: table.readUInt16BE(entry + 2),
      language: table.readUInt16BE(entry + 4),
      id: table.readUInt16BE(entry + 6),
      data: table.subarray(start, start + table.readUInt16BE(entry + 8)),
    };
  });
}

export function readNameText({ platform, data }: NameRecord) {
  return platform === 0 || platform === 3
    ? Buffer.from(data).swap16().toString("utf16le")
    : data.toString("latin1");
}

function buildNameTable(subset: Buffer, source: NameRecord[], weight: string) {
  const postScriptName = `OGSans-${weight}`;
  const renamed = new Map([
    [1, "OG Sans"],
    [3, `1.309;${postScriptName}`],
    [4, `OG Sans ${weight}`],
    [6, postScriptName],
    [16, "OG Sans"],
    [17, weight],
  ]);
  const subsetNames = readNameRecords(subset);
  const records = new Map<string, NameRecord>();
  const add = (record: NameRecord) => {
    const { platform, encoding, language, id } = record;
    records.set(`${platform}:${encoding}:${language}:${id}`, record);
  };

  for (const record of subsetNames) {
    if (!renamed.has(record.id)) add(record);
  }
  for (const record of source) {
    if ([0, 13, 14].includes(record.id)) add(record);
  }
  for (const record of [...subsetNames, ...source]) {
    if (!renamed.has(record.id)) continue;
    for (const [id, name] of renamed) {
      const data =
        record.platform === 0 || record.platform === 3
          ? Buffer.from(name, "utf16le").swap16()
          : Buffer.from(name, "ascii");
      add({ ...record, id, data });
    }
  }

  const sorted = [...records.values()].sort(
    (a, b) =>
      a.platform - b.platform ||
      a.encoding - b.encoding ||
      a.language - b.language ||
      a.id - b.id,
  );
  const header = Buffer.alloc(6 + sorted.length * 12);
  header.writeUInt16BE(sorted.length, 2);
  header.writeUInt16BE(header.length, 4);
  let offset = 0;
  for (const [i, record] of sorted.entries()) {
    const entry = 6 + i * 12;
    header.writeUInt16BE(record.platform, entry);
    header.writeUInt16BE(record.encoding, entry + 2);
    header.writeUInt16BE(record.language, entry + 4);
    header.writeUInt16BE(record.id, entry + 6);
    header.writeUInt16BE(record.data.length, entry + 8);
    header.writeUInt16BE(offset, entry + 10);
    offset += record.data.length;
  }
  return Buffer.concat([header, ...sorted.map(({ data }) => data)]);
}

export function checksum(data: Buffer) {
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const word =
      ((data[i] ?? 0) << 24) |
      ((data[i + 1] ?? 0) << 16) |
      ((data[i + 2] ?? 0) << 8) |
      (data[i + 3] ?? 0);
    sum = (sum + word) >>> 0;
  }
  return sum;
}

function replaceNameTable(subset: Buffer, name: Buffer) {
  const tables = readFontTables(subset);
  const directory = Buffer.from(subset.subarray(0, 12 + 16 * tables.size));
  const buffers = [directory];
  let offset = directory.length;
  let entry = 12;
  let adjustment = 0;
  for (const [tag, table] of tables) {
    const data = tag === "name" ? name : table.data;
    const padded = Buffer.alloc(Math.ceil(data.length / 4) * 4);
    data.copy(padded);
    if (tag === "head") {
      adjustment = offset + 8;
      padded.writeUInt32BE(0, 8);
    }
    directory.writeUInt32BE(checksum(padded), entry + 4);
    directory.writeUInt32BE(offset, entry + 8);
    directory.writeUInt32BE(data.length, entry + 12);
    buffers.push(padded);
    offset += padded.length;
    entry += 16;
  }
  if (!adjustment) throw new Error("Font is missing the head table.");
  const font = Buffer.concat(buffers);
  font.writeUInt32BE((sfntChecksum - checksum(font)) >>> 0, adjustment);
  return font;
}

async function main() {
  const text = [
    ...jobs.map(({ name }) => name),
    ...IMPACT_LABELS,
    SUMMARY_BASIS_NOTE,
    TASK_BLOCK_FOOTNOTE,
    SITE_NAME,
    ...HERO_QUESTION,
    // Route new result title literals through formatResultTitle so the font subset covers them.
    formatResultTitle(jobs.slice(0, 3).map(({ name }) => name)),
    ...(await readImageCopy()),
    "0123456789.·: ",
  ].join(" ");
  const characters = [...new Set(text)].sort();

  const fonts = await Promise.all(
    weights.map(async (weight) => {
      const path = new URL(`og-sans-${weight.toLowerCase()}.otf`, output);
      if (check) {
        const data = await readFile(path);
        assertCoverage(data, path, characters);
        return { path, data };
      }
      // Source OTFs: https://github.com/orioncactus/pretendard/releases/tag/v1.3.9
      const source = new URL(`.og-src/Pretendard-${weight}.otf`, root);
      const original = await readFile(source);
      const names = readNameRecords(original);
      const versions = names.filter(({ id }) => id === 5).map(readNameText);
      if (
        !versions.length ||
        versions.some((version) => !version.includes("1.309"))
      ) {
        throw new Error(
          `${source.pathname} must be Pretendard 1.3.9 (name ID 5: 1.309).`,
        );
      }
      assertCoverage(original, source, characters);
      const subset = await subsetFont(original, characters.join(""), {
        targetFormat: "sfnt",
      });
      const data = replaceNameTable(
        subset,
        buildNameTable(subset, names, weight),
      );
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

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
