import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { canonicalPair, isSlug } from "@/lib/pair";
import type { JobIndexEntry } from "@/lib/types";
import { searchJobs } from "./job-search";

const focusOutline =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime";
const actionButton = `min-h-11 min-w-11 rounded-md bg-lime px-4 font-semibold text-ink enabled:hover:bg-lime/90 enabled:active:bg-lime/80 disabled:opacity-50 ${focusOutline}`;

export default function CompareTool() {
  const router = useRouter();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [index, setIndex] = useState<JobIndexEntry[] | "error" | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState<JobIndexEntry[]>([]);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  useEffect(() => {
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
  }, [attempt]);

  const atLimit = selected.length === 3;
  const canCompare = selected.length >= 2;
  const selectedSlugs = new Set(selected.map((job) => job.slug));
  const jobs = Array.isArray(index) ? index : [];
  const candidates = atLimit ? [] : searchJobs(jobs, query, selectedSlugs);
  // The generated index is already sorted by popularRank.
  const popularJobs = jobs
    .filter((job) => !selectedSlugs.has(job.slug))
    .slice(0, 6);
  const expanded = open && candidates.length > 0;
  const activeJob =
    expanded && activeIndex !== null ? candidates[activeIndex] : undefined;
  const activeId = activeJob ? `${id}-${activeJob.slug}` : undefined;
  const noResults =
    Array.isArray(index) &&
    !atLimit &&
    query.trim().length > 0 &&
    candidates.length === 0;

  useEffect(() => {
    if (activeId)
      document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  function closeList() {
    setOpen(false);
    setActiveIndex(null);
  }

  function selectJob(job: JobIndexEntry) {
    setSelected((current) => {
      if (
        current.length >= 3 ||
        current.some(({ slug }) => slug === job.slug)
      ) {
        return current;
      }
      return [...current, job];
    });
    setQuery("");
    inputRef.current?.focus();
    closeList();
  }

  function handleInputKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        if (
          !candidates.length ||
          event.altKey ||
          event.ctrlKey ||
          event.metaKey ||
          event.shiftKey
        )
          return;
        event.preventDefault();
        const last = candidates.length - 1;
        const down = event.key === "ArrowDown";
        setOpen(true);
        setActiveIndex((current) => {
          if (current === null) return down ? 0 : last;
          return down ? Math.min(current + 1, last) : Math.max(current - 1, 0);
        });
        break;
      }
      case "Enter":
        if (activeJob) {
          event.preventDefault();
          selectJob(activeJob);
        }
        break;
      case "Escape":
        if (expanded || query) {
          event.preventDefault();
          if (!expanded) setQuery("");
          closeList();
        }
        break;
      case "ArrowLeft":
      case "ArrowRight":
      case "Home":
      case "End":
        setActiveIndex(null);
        break;
    }
  }

  return (
    <div className="space-y-3 px-4 py-5 text-dark-primary sm:px-6">
      <div>
        <label htmlFor={`${id}-search`} className="mb-2 block font-semibold">
          직업 검색
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            id={`${id}-search`}
            role="combobox"
            aria-expanded={expanded}
            aria-controls={`${id}-options`}
            aria-autocomplete="list"
            aria-activedescendant={activeId}
            aria-describedby={atLimit ? `${id}-selection-status` : undefined}
            autoComplete="off"
            placeholder="직업명, 별칭, 초성으로 검색"
            readOnly={!Array.isArray(index) || atLimit}
            value={query}
            onFocus={() => setOpen(true)}
            onClick={() => setOpen(true)}
            onBlur={closeList}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(null);
              setOpen(true);
            }}
            onKeyDown={handleInputKey}
            className={`block min-h-11 w-full rounded-md border border-dark-secondary bg-ink px-3 placeholder:text-dark-secondary ${focusOutline}`}
          />
          <ul
            id={`${id}-options`}
            role="listbox"
            aria-label="직업 검색 후보"
            hidden={!expanded}
            className="absolute inset-x-0 top-full z-10 mt-2 max-h-56 overflow-y-auto rounded-md border border-dark-secondary bg-ink shadow-lg"
          >
            {expanded &&
              candidates.map((job) => (
                <li
                  id={`${id}-${job.slug}`}
                  key={job.slug}
                  role="option"
                  aria-selected={job === activeJob}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectJob(job)}
                  className="flex min-h-11 cursor-pointer items-center px-3 py-2 break-keep hover:bg-lime/10 active:bg-lime/20 aria-selected:bg-lime aria-selected:text-ink"
                >
                  {job.name}
                </li>
              ))}
          </ul>
        </div>
        <p aria-live="polite" className="min-h-6 text-dark-secondary">
          {noResults ? "이 직업은 아직 없어요" : ""}
        </p>
      </div>

      <div>
        <p id={`${id}-popular`} className="mb-2 font-semibold">
          인기 직업
        </p>
        <div className="min-h-37 sm:min-h-24">
          <p role="status" className="text-dark-secondary">
            {index === "error"
              ? "직업 목록을 불러오지 못했어요."
              : index === null
                ? "직업 목록을 불러오는 중이에요."
                : ""}
          </p>
          {index === "error" && (
            <button
              type="button"
              className={`mt-2 ${actionButton}`}
              onClick={() => {
                inputRef.current?.focus();
                setIndex(null);
                setAttempt((count) => count + 1);
              }}
            >
              다시 시도
            </button>
          )}
          {Array.isArray(index) && (
            <ul
              role="list"
              aria-labelledby={`${id}-popular`}
              className="grid grid-cols-2 gap-2 sm:grid-cols-3"
            >
              {popularJobs.map((job) => (
                <li key={job.slug}>
                  <button
                    type="button"
                    disabled={atLimit}
                    onClick={() => selectJob(job)}
                    className={`min-h-11 w-full min-w-11 rounded-md border border-dark-secondary px-2 leading-5 break-keep enabled:hover:bg-lime/10 enabled:active:bg-lime/20 disabled:opacity-50 ${focusOutline}`}
                  >
                    {job.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {selected.length > 0 && (
        <div>
          <p id={`${id}-selected`} className="mb-2 font-semibold">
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
                  onClick={() => {
                    setSelected((current) =>
                      current.filter(({ slug }) => slug !== job.slug),
                    );
                    inputRef.current?.focus();
                  }}
                >
                  <span aria-hidden="true">×</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <p
          id={`${id}-selection-status`}
          aria-live="polite"
          className="min-h-6 text-dark-secondary"
        >
          {atLimit
            ? "직업은 최대 3개까지 고를 수 있어요."
            : !canCompare
              ? "직업을 2개 이상 골라 주세요."
              : ""}
        </p>
        <button
          type="button"
          disabled={!canCompare}
          aria-describedby={!canCompare ? `${id}-selection-status` : undefined}
          onClick={() =>
            router.push(`/vs/${canonicalPair([...selectedSlugs])}`)
          }
          className={`mt-2 w-full sm:w-auto ${actionButton}`}
        >
          비교하기
        </button>
      </div>
    </div>
  );
}
