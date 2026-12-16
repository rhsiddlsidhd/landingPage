import { MAX_SELECTED_JOBS } from "../../lib/pair.ts";
import type { JobIndexEntry } from "../../lib/types.ts";
import { objectParticle } from "./job-search.ts";

export interface CompareState {
  selected: JobIndexEntry[];
  selectionAnnouncement: string;
  query: string;
  open: boolean;
  activeIndex: number | null;
}

export const initialCompareState: CompareState = {
  selected: [],
  selectionAnnouncement: "",
  query: "",
  open: false,
  activeIndex: null,
};

export function isAtLimit(state: CompareState): boolean {
  return state.selected.length === MAX_SELECTED_JOBS;
}

export function getSelectedSlugs(state: CompareState) {
  return new Set(state.selected.map((job) => job.slug));
}

export function toggleJob(
  state: CompareState,
  job: JobIndexEntry,
): CompareState {
  const removing = state.selected.some(({ slug }) => slug === job.slug);
  if (!removing && isAtLimit(state)) return state;

  const next = removing
    ? state.selected.filter(({ slug }) => slug !== job.slug)
    : [...state.selected, job];

  return {
    selected: next,
    selectionAnnouncement: `${job.name}${objectParticle(job.name)} ${removing ? "뺐어요" : "골랐어요"}. ${next.length}개 선택됨`,
    query: removing ? state.query : "",
    open: false,
    activeIndex: null,
  };
}

export function typeQuery(state: CompareState, query: string): CompareState {
  return { ...state, query, open: true, activeIndex: null };
}

// Transitions return the same object when nothing changes, so React skips the
// render like it did for the separate useState setters.
export function openList(state: CompareState): CompareState {
  return state.open ? state : { ...state, open: true };
}

export function closeList(state: CompareState): CompareState {
  return !state.open && state.activeIndex === null
    ? state
    : { ...state, open: false, activeIndex: null };
}

export function moveActive(
  state: CompareState,
  down: boolean,
  last: number,
): CompareState {
  const current = state.activeIndex;
  const activeIndex =
    current === null
      ? down
        ? 0
        : last
      : down
        ? Math.min(current + 1, last)
        : Math.max(current - 1, 0);

  return state.open && state.activeIndex === activeIndex
    ? state
    : { ...state, open: true, activeIndex };
}

export function escapeList(
  state: CompareState,
  expanded: boolean,
): CompareState {
  // Escape does nothing when the list is closed and the query is empty.
  if (!expanded && !state.query) return state;
  return {
    ...state,
    query: expanded ? state.query : "",
    open: false,
    activeIndex: null,
  };
}

export function clearActive(state: CompareState): CompareState {
  return state.activeIndex === null ? state : { ...state, activeIndex: null };
}
