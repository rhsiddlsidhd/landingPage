import { readFileSync, realpathSync } from "node:fs";
import { resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import { isSlug } from "../src/lib/pair.ts";

const repositoryData = new URL("../data/", import.meta.url);
const defaultOutput = fileURLToPath(new URL("../src/data/", import.meta.url));

export interface MappedJob {
  slug: string;
  name: string;
  aliases: string[];
  field: string;
  isco08: string;
  popularRank: string;
}

export type JobIdentity = Omit<MappedJob, "popularRank">;

export interface RawTask {
  isco08: string;
  taskId: string;
  text: string;
  impact: number;
  summaryImpact: number;
}

export interface Translation {
  id: string;
  isco08: string;
  text: string;
  label: string;
}

export interface DataSources {
  jobs: MappedJob[];
  rawTasks: RawTask[];
  translations: Translation[];
}

export function parseCsv(csv: string): string[][] {
  let input = csv.replace(/^\uFEFF/, "");
  if (!input) return [];
  if (!input.endsWith("\n")) input += "\n";

  // Consume one field at a time. CR and LF inside quotes belong to the cell.
  const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n)/gy;
  const rows: string[][] = [];
  let row: string[] = [];
  while (field.lastIndex < input.length) {
    const match = field.exec(input);
    if (!match)
      throw new Error(`Invalid CSV field in record ${rows.length + 1}`);
    row.push(match[1]?.replaceAll('""', '"') ?? match[2]);
    if (match[3] !== ",") {
      rows.push(row);
      row = [];
    }
  }
  return rows;
}

function readCsv<Column extends string>(file: URL, columns: readonly Column[]) {
  try {
    const [header = [], ...rows] = parseCsv(readFileSync(file, "utf8"));
    const positions = columns.map((column) => {
      const index = header.indexOf(column);
      if (index < 0 || index !== header.lastIndexOf(column)) {
        throw new Error(`Missing or duplicate CSV column ${column}`);
      }
      return index;
    });
    return rows.map((row, index) => {
      if (row.length !== header.length) {
        throw new Error(`Wrong number of columns in CSV record ${index + 2}`);
      }
      return Object.fromEntries(
        columns.map((column, i) => [column, row[positions[i]]]),
      ) as Record<Column, string>;
    });
  } catch (error) {
    throw new Error(`${fileURLToPath(file)}: ${errorMessage(error)}`);
  }
}

function readNumber(cell: string): number {
  const number = cell.trim() === "" ? NaN : Number(cell);
  // Remove floating-point noise from the XLSX-to-CSV export (ADR-0020).
  const normalized = Number.isFinite(number)
    ? Number(number.toPrecision(12))
    : number;
  return normalized === 0 ? 0 : normalized;
}

export function readDataSources(root = repositoryData): DataSources {
  const jobs = readCsv(new URL("mapping/jobs.csv", root), [
    "slug",
    "name_ko",
    "aliases",
    "field",
    "isco08",
    "popular_rank",
  ]).map((row) => ({
    slug: row.slug,
    name: row.name_ko.normalize("NFC"),
    aliases: row.aliases.split("|").map((alias) => alias.normalize("NFC")),
    field: row.field.normalize("NFC"),
    isco08: row.isco08,
    popularRank: row.popular_rank,
  }));
  const rawTasks = readCsv(
    new URL("raw/Final_Scores_ISCO08_Gmyrek_et_al_2025.csv", root),
    ["ISCO_08", "taskID", "Task_ISCO", "score_2025", "mean_score_2025"],
  ).map((row) => ({
    isco08: row.ISCO_08,
    taskId: row.taskID,
    text: row.Task_ISCO,
    impact: readNumber(row.score_2025),
    summaryImpact: readNumber(row.mean_score_2025),
  }));
  const translations = readCsv(new URL("mapping/tasks-ko.csv", root), [
    "task_id",
    "isco08",
    "task_en",
    "task_ko",
  ]).map((row) => ({
    id: row.task_id,
    isco08: row.isco08,
    text: row.task_en,
    label: row.task_ko.normalize("NFC"),
  }));

  return { jobs, rawTasks, translations };
}

export function taskKey(task: RawTask): string {
  return `${task.isco08}-${task.taskId}`;
}

export function isImpact(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 1
  );
}

function isNonEmptyTrimmed(value: string): boolean {
  return value !== "" && value === value.trim();
}

export function checkJobs(
  jobs: readonly JobIdentity[],
  location: string,
  rawIscos: ReadonlySet<string>,
  errors: string[],
): void {
  const slugs = new Set<string>();
  const names = new Map<string, number>();
  for (const [position, { slug, name, field, isco08 }] of jobs.entries()) {
    if (!isNonEmptyTrimmed(slug)) {
      errors.push(
        `${location}: slug ${JSON.stringify(slug)} must be non-empty and trimmed`,
      );
    } else if (slug.split("-").includes("vs")) {
      errors.push(
        `${location}: slug "${slug}" contains the reserved "vs" token`,
      );
    } else if (!isSlug(slug)) {
      errors.push(`${location}: invalid slug "${slug}"`);
    }
    if (slugs.has(slug)) errors.push(`${location}: duplicate slug "${slug}"`);
    slugs.add(slug);

    const normalized = name.normalize("NFC");
    if (!isNonEmptyTrimmed(name)) {
      errors.push(
        `${location}: name for ${slug} must be non-empty and trimmed`,
      );
    } else if (names.has(normalized)) {
      errors.push(`${location}: duplicate name "${name}"`);
    } else {
      names.set(normalized, position);
    }

    if (!isNonEmptyTrimmed(field)) {
      errors.push(
        `${location}: field for ${slug} must be non-empty and trimmed`,
      );
    }
    if (!isNonEmptyTrimmed(isco08)) {
      errors.push(
        `${location}: isco08 for ${slug} must be non-empty and trimmed`,
      );
    } else if (!/^\d{4}$/.test(isco08)) {
      errors.push(
        `${location}: ISCO "${isco08}" for ${slug} must have 4 digits`,
      );
    } else if (!rawIscos.has(isco08)) {
      errors.push(`${location}: no raw tasks for ISCO ${isco08} (${slug})`);
    }
  }

  const aliases = new Map<string, number>();
  for (const [position, job] of jobs.entries()) {
    for (const alias of job.aliases) {
      if (!isNonEmptyTrimmed(alias)) {
        errors.push(
          `${location}: alias ${JSON.stringify(alias)} for ${job.slug} must be non-empty and trimmed`,
        );
        continue;
      }
      const normalized = alias.normalize("NFC");
      const nameOwner = names.get(normalized);
      const aliasOwner = aliases.get(normalized);
      const other = [nameOwner, aliasOwner].find(
        (owner) => owner !== undefined && owner !== position,
      );
      if (other !== undefined) {
        errors.push(
          `${location}: alias collision "${alias}" between ${job.slug} and ${jobs[other].slug}`,
        );
      }
      if (aliasOwner === undefined) aliases.set(normalized, position);
    }
  }
}

export function checkDataSources({
  jobs,
  rawTasks,
  translations,
}: DataSources): string[] {
  const errors: string[] = [];
  checkJobs(
    jobs,
    "jobs.csv",
    new Set(rawTasks.map((task) => task.isco08)),
    errors,
  );
  const ranks = new Map<string, string>();
  for (const { slug, popularRank } of jobs) {
    if (
      !/^[1-9]\d*$/.test(popularRank) ||
      !Number.isSafeInteger(Number(popularRank))
    ) {
      errors.push(
        `jobs.csv: popular_rank for ${slug} must be a positive safe integer written in plain digits (${JSON.stringify(popularRank)})`,
      );
      continue;
    }
    const owner = ranks.get(popularRank);
    if (owner !== undefined) {
      errors.push(
        `jobs.csv: duplicate popular_rank ${popularRank} for ${owner} and ${slug}`,
      );
    }
    ranks.set(popularRank, slug);
  }

  const mappedIscos = new Set(jobs.map((job) => job.isco08));
  const expected = new Map<string, RawTask>();
  const means = new Map<string, number>();
  for (const task of rawTasks) {
    const { isco08, taskId, impact, summaryImpact } = task;
    const id = taskKey(task);
    if (!/^\d+$/.test(taskId)) {
      errors.push(
        `Raw CSV: taskID ${JSON.stringify(taskId)} for ISCO ${isco08} must contain only digits`,
      );
    }
    if (mappedIscos.has(isco08)) {
      if (expected.has(id)) errors.push(`Raw CSV: duplicate task ${id}`);
      expected.set(id, task);
      if (!isImpact(impact)) {
        errors.push(`Raw CSV: impact for ${id} must be a number in [0, 1]`);
      }
    }
    if (!isImpact(summaryImpact)) {
      errors.push(
        `Raw CSV: summaryImpact for ${id} must be a number in [0, 1]`,
      );
      continue;
    }
    const mean = means.get(isco08);
    if (mean === undefined) means.set(isco08, summaryImpact);
    else if (mean !== summaryImpact) {
      errors.push(
        `Raw CSV: mean_score_2025 for ${id} differs from ISCO ${isco08} mean (expected ${mean}, found ${summaryImpact})`,
      );
    }
  }
  if (errors.length) return errors;

  const translated = new Set<string>();
  for (const { id, isco08, text, label } of translations) {
    if (translated.has(id))
      errors.push(`tasks-ko.csv: duplicate translation for ${id}`);
    translated.add(id);
    const task = expected.get(id);
    if (!task || task.isco08 !== isco08) {
      errors.push(
        `tasks-ko.csv: translation ${id} has no mapped raw task for ISCO ${isco08}`,
      );
      continue;
    }
    if (!label.trim()) errors.push(`tasks-ko.csv: empty task_ko for ${id}`);
    if (text !== task.text) {
      errors.push(`tasks-ko.csv: task_en differs from raw Task_ISCO for ${id}`);
    }
  }
  for (const id of expected.keys()) {
    if (!translated.has(id))
      errors.push(`tasks-ko.csv: missing translation for ${id}`);
  }
  return errors;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function runDataCli(
  moduleUrl: string,
  option: "out" | "data",
  run: (directory: string, sources: URL) => void,
): void {
  // Compare real paths so junctions, subst drives or drive-letter case cannot
  // make the CLI silently skip its checks and exit 0.
  const entry = process.argv[1];
  if (
    !entry ||
    realpathSync.native(entry) !== realpathSync.native(fileURLToPath(moduleUrl))
  )
    return;
  try {
    const { values } = parseArgs({
      options: { [option]: { type: "string" }, sources: { type: "string" } },
    });
    const sources =
      values.sources === undefined
        ? repositoryData
        : pathToFileURL(resolve(values.sources) + sep);
    run(values[option] ?? defaultOutput, sources);
  } catch (error) {
    console.error(errorMessage(error));
    process.exitCode = 1;
  }
}
