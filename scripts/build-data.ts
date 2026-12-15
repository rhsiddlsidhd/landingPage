import { mkdirSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { toChosung } from "../src/lib/hangul.ts";
import { isSlug } from "../src/lib/pair.ts";
import type { JobDetail, JobIndexEntry } from "../src/lib/types.ts";
import {
  checkDataSources,
  readDataSources,
  runDataCli,
  taskKey,
} from "./data-lib.ts";
import type { DataSources } from "./data-lib.ts";

function writeJson(file: string, value: JobIndexEntry[] | JobDetail): void {
  writeFileSync(file, JSON.stringify(value, null, 2) + "\n", "utf8");
}

export function buildData({ jobs, rawTasks, translations }: DataSources) {
  const index = jobs.map(
    ({ slug, name, aliases, field, isco08, popularRank }) => {
      if (!isSlug(slug)) throw new Error(`Invalid slug in jobs.csv: ${slug}`);
      return {
        slug,
        name,
        aliases: [...aliases],
        chosung: toChosung(name),
        field,
        isco08,
        popularRank: Number(popularRank),
      };
    },
  );
  index.sort((a, b) => a.popularRank - b.popularRank);

  const jobsByIsco = Map.groupBy(index, (job) => job.isco08);
  const tasksByIsco = Map.groupBy(rawTasks, (task) => task.isco08);
  const translationById = new Map(translations.map((task) => [task.id, task]));
  const details = new Map<string, JobDetail>();
  for (const [isco08, group] of jobsByIsco) {
    const raw = tasksByIsco.get(isco08);
    if (!raw?.length) throw new Error(`No raw tasks for ISCO ${isco08}`);
    const { summaryImpact } = raw[0];

    raw.sort(
      (a, b) => b.impact - a.impact || Number(a.taskId) - Number(b.taskId),
    );
    const tasks = raw.map((task) => {
      const id = taskKey(task);
      const translation = translationById.get(id);
      if (!translation?.label.trim())
        throw new Error(`Missing task_ko for ${id}`);
      return { label: translation.label, impact: task.impact };
    });

    const slugs = group.map((job) => job.slug).sort();
    for (const { slug, name } of group) {
      const filename = `${slug}.json`;
      if (details.has(filename))
        throw new Error(`Duplicate slug in jobs.csv: ${slug}`);
      details.set(filename, {
        slug,
        name,
        isco08,
        summaryImpact,
        tasks,
        sameIscoSlugs: slugs.filter((other) => other !== slug),
      });
    }
  }

  return { index, details };
}

export function writeData(
  { index, details }: ReturnType<typeof buildData>,
  out: string,
): void {
  const jobsDir = join(out, "jobs");
  mkdirSync(jobsDir, { recursive: true });
  for (const [filename, detail] of details)
    writeJson(join(jobsDir, filename), detail);
  for (const entry of readdirSync(jobsDir, { withFileTypes: true })) {
    if (
      entry.isFile() &&
      entry.name.endsWith(".json") &&
      !details.has(entry.name)
    ) {
      unlinkSync(join(jobsDir, entry.name));
    }
  }
  writeJson(join(out, "jobs-index.json"), index);
}

runDataCli(import.meta.url, "out", (directory, root) => {
  const sources = readDataSources(root);
  const errors = checkDataSources(sources);
  if (errors.length) throw new Error(errors.join("\n"));
  writeData(buildData(sources), directory);
});
