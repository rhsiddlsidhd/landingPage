import { useEffect, useState } from "react";
import { isSlug } from "@/lib/pair";
import type { JobIndexEntry } from "@/lib/types";

// The index JSON stays in its own chunk (ADR-0022). Resetting to null retries;
// call retry only after a failed load.
export type JobIndexState = JobIndexEntry[] | "error" | null;

export function useJobIndex() {
  const [index, setIndex] = useState<JobIndexState>(null);

  useEffect(() => {
    if (index !== null) return;
    let active = true;

    async function loadIndex() {
      try {
        const { default: jobs } = await import("@/data/jobs-index.json");
        if (active) {
          setIndex(
            jobs.flatMap((job) =>
              isSlug(job.slug) ? [{ ...job, slug: job.slug }] : [],
            ),
          );
        }
      } catch {
        if (active) setIndex("error");
      }
    }

    void loadIndex();
    return () => {
      active = false;
    };
  }, [index]);

  return [index, () => setIndex(null)] as const;
}
