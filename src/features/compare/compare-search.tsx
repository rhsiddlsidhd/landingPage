import { useEffect, useRef } from "react";
import type { Dispatch, KeyboardEvent, SetStateAction } from "react";
import type { JobIndexEntry } from "@/lib/types";
import {
  clearActive,
  closeList,
  escapeList,
  getSelectedSlugs,
  isAtLimit,
  moveActive,
  openList,
  toggleJob,
  typeQuery,
  type CompareState,
} from "./compare-state";
import type { JobIndexState } from "./use-job-index";
import { focusOutline } from "./compare-styles";
import { searchJobs } from "./job-search";

interface CompareSearchProps {
  id: string;
  state: CompareState;
  setState: Dispatch<SetStateAction<CompareState>>;
  index: JobIndexState;
}

export function CompareSearch({
  id,
  state,
  setState,
  index,
}: CompareSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { query, open, activeIndex } = state;
  const atLimit = isAtLimit(state);
  const indexReady = Array.isArray(index);
  const candidates =
    indexReady && !atLimit
      ? searchJobs(index, query, getSelectedSlugs(state))
      : [];
  const expanded = open && candidates.length > 0;
  const activeJob =
    expanded && activeIndex !== null ? candidates[activeIndex] : undefined;
  const activeId = activeJob ? `${id}-${activeJob.slug}` : undefined;
  const noResults =
    indexReady &&
    !atLimit &&
    query.trim().length > 0 &&
    candidates.length === 0;

  useEffect(() => {
    if (activeId)
      document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  function selectOption(job: JobIndexEntry) {
    inputRef.current?.focus();
    setState((s) => toggleJob(s, job));
  }

  function handleInputKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;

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
        const down = event.key === "ArrowDown";
        const last = candidates.length - 1;
        setState((s) => moveActive(s, down, last));
        break;
      }
      case "Enter":
        if (activeJob) {
          event.preventDefault();
          selectOption(activeJob);
        }
        break;
      case "Escape":
        if (expanded || query) {
          event.preventDefault();
          setState((s) => escapeList(s, expanded));
        }
        break;
      case "ArrowLeft":
      case "ArrowRight":
      case "Home":
      case "End":
        setState(clearActive);
        break;
    }
  }

  return (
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
          aria-busy={index === null}
          aria-describedby={
            atLimit
              ? `${id}-selection-status`
              : !indexReady
                ? `${id}-search-status`
                : undefined
          }
          autoComplete="off"
          placeholder="직업명, 별칭, 초성으로 검색"
          readOnly={!indexReady || atLimit}
          value={query}
          onFocus={() => setState(openList)}
          onClick={() => setState(openList)}
          onBlur={() => setState(closeList)}
          onChange={(event) => {
            const next = event.target.value;
            setState((s) => typeQuery(s, next));
          }}
          onKeyDown={handleInputKey}
          className={`block min-h-11 w-full rounded-md border border-dark-secondary bg-ink px-3 placeholder:text-dark-secondary ${focusOutline}`}
        />
        <ul
          id={`${id}-options`}
          role="listbox"
          aria-label="직업 검색 후보"
          hidden={!expanded}
          onMouseDown={(event) => event.preventDefault()}
          className="absolute inset-x-0 top-full z-10 mt-2 max-h-56 overflow-y-auto rounded-md border border-dark-secondary bg-ink shadow-lg"
        >
          {expanded &&
            candidates.map((job) => (
              <li
                id={`${id}-${job.slug}`}
                key={job.slug}
                role="option"
                aria-selected={job === activeJob}
                onClick={() => selectOption(job)}
                className="flex min-h-11 cursor-pointer items-center px-3 py-2 break-keep hover:bg-lime/10 active:bg-lime/20 aria-selected:bg-lime aria-selected:text-ink"
              >
                {job.name}
              </li>
            ))}
        </ul>
      </div>
      <p
        id={`${id}-search-status`}
        aria-live="polite"
        className="min-h-6 text-dark-secondary"
      >
        {index === "error"
          ? "직업 목록을 불러오지 못했어요."
          : index === null
            ? "직업 목록을 불러오는 중이에요."
            : noResults
              ? "이 직업은 아직 없어요"
              : ""}
      </p>
    </div>
  );
}
