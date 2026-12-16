import type { Dispatch, RefObject, SetStateAction } from "react";
import type { JobIndexEntry } from "@/lib/types";
import {
  getSelectedSlugs,
  isAtLimit,
  toggleJob,
  type CompareState,
} from "./compare-state";
import { actionButton, focusOutline } from "./compare-styles";

interface PopularJobsProps {
  id: string;
  labelRef: RefObject<HTMLParagraphElement | null>;
  state: CompareState;
  setState: Dispatch<SetStateAction<CompareState>>;
  index: readonly JobIndexEntry[] | "error" | null;
  retry: () => void;
}

export function PopularJobs({
  id,
  labelRef,
  state,
  setState,
  index,
  retry,
}: PopularJobsProps) {
  const indexError = index === "error";
  const indexReady = Array.isArray(index);
  // The generated index is already sorted by popularRank.
  const popularJobs = indexReady ? index.slice(0, 6) : [];
  const selectedSlugs = getSelectedSlugs(state);
  const atLimit = isAtLimit(state);

  return (
    <div>
      <p
        ref={labelRef}
        id={`${id}-popular`}
        tabIndex={-1}
        className="mb-2 font-semibold focus:outline-none"
      >
        인기 직업
      </p>
      <div className="min-h-37 sm:min-h-24">
        {indexError && (
          <button
            type="button"
            className={actionButton}
            onClick={() => {
              labelRef.current?.focus();
              retry();
            }}
          >
            다시 시도
          </button>
        )}
        {indexReady && (
          <ul
            role="list"
            aria-labelledby={`${id}-popular`}
            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            {popularJobs.map((job) => {
              const pressed = selectedSlugs.has(job.slug);
              const unavailable = atLimit && !pressed;
              return (
                <li key={job.slug}>
                  <button
                    type="button"
                    aria-pressed={pressed}
                    aria-disabled={unavailable}
                    onClick={(event) => {
                      event.currentTarget.focus();
                      setState((s) => toggleJob(s, job));
                    }}
                    className={`min-h-11 w-full min-w-11 rounded-md border border-dark-secondary px-2 leading-5 break-keep hover:bg-lime/10 active:bg-lime/20 aria-disabled:opacity-50 aria-pressed:border-lime aria-pressed:bg-lime/20 ${focusOutline}`}
                  >
                    {job.name}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
