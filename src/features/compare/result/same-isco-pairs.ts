import type { JobDetail } from "../../../lib/types.ts";

export function getSameIscoPairs(jobs: readonly JobDetail[]) {
  return jobs.flatMap((job, index) =>
    jobs
      .slice(index + 1)
      .filter(
        (other) =>
          job.sameIscoSlugs.includes(other.slug) &&
          other.sameIscoSlugs.includes(job.slug),
      )
      .map((other): [JobDetail, JobDetail] => [job, other]),
  );
}
