import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cacheLife } from "next/cache";
import type { JobDetail, Slug } from "./types";

export async function getJobDetail(slug: Slug): Promise<JobDetail> {
  "use cache";
  cacheLife("max");

  const json = await readFile(
    join(process.cwd(), "src/data/jobs", `${slug}.json`),
    "utf8",
  );
  return JSON.parse(json) as JobDetail;
}
