import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { inspect, isDeepStrictEqual } from "node:util";

import type { JobDetail } from "../src/lib/types.ts";
import { buildData } from "./build-data.ts";
import {
  checkDataSources,
  checkJobs,
  errorMessage,
  isImpact,
  readDataSources,
  runDataCli,
} from "./data-lib.ts";
import type { DataSources, JobIdentity } from "./data-lib.ts";

interface CheckInput extends DataSources {
  publishedSlugs: readonly string[];
  index: unknown;
  details: ReadonlyMap<string, unknown>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isJobIdentity(
  value: unknown,
  path: string,
  errors: string[],
): value is JobIdentity {
  if (!isRecord(value)) {
    errors.push(path);
    return false;
  }
  const invalidFields = ["slug", "name", "field", "isco08"].filter(
    (field) => typeof value[field] !== "string",
  );
  if (
    !Array.isArray(value.aliases) ||
    !value.aliases.every((alias) => typeof alias === "string")
  ) {
    invalidFields.push("aliases");
  }
  if (!invalidFields.length) return true;
  const slug = typeof value.slug === "string" ? ` (${value.slug})` : "";
  errors.push(`${path}${slug}: invalid ${invalidFields.join(", ")}`);
  return false;
}

function compare(
  actual: unknown,
  expected: unknown,
  path: string,
  errors: string[],
): void {
  if (isDeepStrictEqual(actual, expected)) return;

  if (Array.isArray(actual) && Array.isArray(expected)) {
    if (actual.length !== expected.length) {
      compare(actual.length, expected.length, `${path}.length`, errors);
    } else {
      for (const [i, value] of expected.entries()) {
        compare(actual[i], value, `${path}[${i}]`, errors);
      }
    }
  } else if (isRecord(actual) && isRecord(expected)) {
    for (const key of Object.keys(expected)) {
      compare(
        Object.hasOwn(actual, key) ? actual[key] : undefined,
        expected[key],
        `${path}.${key}`,
        errors,
      );
    }
    for (const key of Object.keys(actual)) {
      if (!Object.hasOwn(expected, key))
        errors.push(`${path}.${key}: unexpected field`);
    }
  } else {
    errors.push(
      `${path}: expected ${inspect(expected)}, found ${inspect(actual)}`,
    );
  }
}

function checkDetail(
  detail: unknown,
  expected: JobDetail,
  path: string,
  errors: string[],
): void {
  if (!isRecord(detail)) {
    errors.push(`${path}: expected a job detail object`);
    return;
  }
  const before = errors.length;
  if (!isImpact(detail.summaryImpact)) {
    errors.push(`${path}: summaryImpact must be a number in [0, 1]`);
  }
  if (!isDeepStrictEqual(detail.sameIscoSlugs, expected.sameIscoSlugs)) {
    errors.push(
      `${path}: sameIscoSlugs must list the sorted other slugs with ISCO ${expected.isco08} (expected ${JSON.stringify(expected.sameIscoSlugs)}, found ${JSON.stringify(detail.sameIscoSlugs)})`,
    );
  }
  if (!Array.isArray(detail.tasks)) {
    errors.push(`${path}: expected a tasks array`);
  } else {
    for (const [position, task] of detail.tasks.entries()) {
      if (!isRecord(task) || !isImpact(task.impact)) {
        errors.push(
          `${path}: task ${position + 1} impact must be a number in [0, 1]`,
        );
      }
      if (
        isRecord(task) &&
        typeof task.label === "string" &&
        !task.label.trim()
      ) {
        errors.push(`${path}: task ${position + 1} label must not be empty`);
      }
    }
  }
  if (errors.length === before) compare(detail, expected, path, errors);
}

export function checkData(input: CheckInput): string[] {
  const errors = checkDataSources(input);
  if (errors.length) return errors;

  if (!Array.isArray(input.index))
    return ["jobs-index.json: expected an array"];
  const index: JobIdentity[] = [];
  for (const [position, job] of input.index.entries()) {
    const path = `jobs-index.json: invalid entry ${position + 1}`;
    if (isJobIdentity(job, path, errors)) index.push(job);
  }
  checkJobs(
    index,
    "jobs-index.json",
    new Set(input.rawTasks.map((task) => task.isco08)),
    errors,
  );
  if (errors.length) return errors;

  const expected = buildData(input);
  const mappedSlugs = new Set(input.jobs.map((job) => job.slug));
  const indexed = new Map(index.map((job) => [job.slug, job]));
  const published = new Set(input.publishedSlugs);
  let previous: string | undefined;
  for (const slug of input.publishedSlugs) {
    if (!mappedSlugs.has(slug)) {
      errors.push(
        `published-slugs.txt: published slug "${slug}" is missing from jobs.csv`,
      );
    } else if (!indexed.has(slug)) {
      errors.push(
        `published-slugs.txt: published slug "${slug}" is missing from jobs-index.json`,
      );
    }
    if (previous !== undefined && slug <= previous) {
      errors.push(
        `published-slugs.txt: slugs must be sorted and unique (${slug})`,
      );
    }
    previous = slug;
  }

  for (const job of expected.index) {
    const actual = indexed.get(job.slug);
    if (actual) compare(actual, job, `jobs-index.json (${job.slug})`, errors);
    else if (!published.has(job.slug)) {
      errors.push(`jobs-index.json: missing slug "${job.slug}" from jobs.csv`);
    }
  }
  for (const { slug } of index) {
    if (!mappedSlugs.has(slug)) {
      errors.push(
        `jobs-index.json: unexpected slug "${slug}" absent from jobs.csv`,
      );
    }
  }
  if (
    indexed.size === expected.index.length &&
    expected.index.every(({ slug }) => indexed.has(slug))
  ) {
    const position = expected.index.findIndex(
      (job, i) => job.slug !== index[i].slug,
    );
    if (position !== -1) {
      errors.push(
        `jobs-index.json: wrong slug order at entry ${position + 1} (expected "${expected.index[position].slug}", found "${index[position].slug}")`,
      );
    }
  }

  for (const [filename, detail] of expected.details) {
    const path = `jobs/${filename}`;
    if (input.details.has(filename))
      checkDetail(input.details.get(filename), detail, path, errors);
    else if (indexed.has(detail.slug)) errors.push(`Missing detail ${path}`);
  }
  for (const filename of input.details.keys()) {
    if (!expected.details.has(filename))
      errors.push(`Unexpected detail file jobs/${filename}`);
  }
  return errors;
}
function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new Error(`${file}: ${errorMessage(error)}`);
  }
}

runDataCli(import.meta.url, "data", (directory, root) => {
  const sources = readDataSources(root);
  const published = readFileSync(
    new URL("mapping/published-slugs.txt", root),
    "utf8",
  );
  const publishedSlugs = published
    ? published.replace(/\r?\n$/, "").split(/\r?\n/)
    : [];
  const index = readJson(join(directory, "jobs-index.json"));
  const jobsDir = join(directory, "jobs");
  const details = new Map<string, unknown>();
  for (const entry of readdirSync(jobsDir, { withFileTypes: true })) {
    const detail =
      entry.isFile() && entry.name.endsWith(".json")
        ? readJson(join(jobsDir, entry.name))
        : null;
    details.set(entry.name, detail);
  }
  const errors = checkData({ ...sources, publishedSlugs, index, details });
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else {
    console.log(
      `Data checks passed (${sources.jobs.length} jobs, ${sources.translations.length} translations).`,
    );
  }
});
