import type { RefObject } from "react";
import type { JobIndexEntry } from "@/lib/types";
import { focusOutline } from "./compare-styles";

interface SelectedJobsProps {
  id: string;
  labelRef: RefObject<HTMLParagraphElement | null>;
  selected: readonly JobIndexEntry[];
  onRemove: (job: JobIndexEntry) => void;
}

export function SelectedJobs({
  id,
  labelRef,
  selected,
  onRemove,
}: SelectedJobsProps) {
  return (
    <div>
      <p
        ref={labelRef}
        id={`${id}-selected`}
        tabIndex={-1}
        className="mb-2 font-semibold focus:outline-none"
      >
        고른 직업
      </p>
      <ul
        role="list"
        aria-labelledby={`${id}-selected`}
        className="flex flex-wrap gap-2"
      >
        {selected.map((job) => (
          <li
            key={job.slug}
            className="flex max-w-full items-center rounded-md bg-lime/10 pl-3"
          >
            <span className="break-keep">{job.name}</span>
            <button
              type="button"
              aria-label={`${job.name} 제거`}
              className={`min-h-11 min-w-11 rounded-md text-xl hover:bg-lime/10 active:bg-lime/20 ${focusOutline}`}
              onClick={() => onRemove(job)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
