import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { canonicalSelection, jobsPath, MAX_SELECTED_JOBS } from "@/lib/pair";
import type { JobIndexEntry } from "@/lib/types";
import { CompareSearch } from "./compare-search";
import { initialCompareState, toggleJob } from "./compare-state";
import { CompareSubmit } from "./compare-submit";
import { searchJobs } from "./job-search";
import { PopularJobs } from "./popular-jobs";
import { SelectedJobs } from "./selected-jobs";
import { useJobIndex } from "./use-job-index";

export default function CompareTool() {
  const router = useRouter();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const popularLabelRef = useRef<HTMLParagraphElement>(null);
  const selectedLabelRef = useRef<HTMLParagraphElement>(null);
  const [index, retry] = useJobIndex();
  const [state, setState] = useState(initialCompareState);
  const { selected, selectionAnnouncement, query, open, activeIndex } = state;

  const atLimit = selected.length === MAX_SELECTED_JOBS;
  const canCompare = selected.length >= 1;
  const indexReady = Array.isArray(index);
  const selectedSlugs = new Set(selected.map((job) => job.slug));
  const candidates =
    indexReady && !atLimit ? searchJobs(index, query, selectedSlugs) : [];
  // The generated index is already sorted by popularRank.
  const popularJobs = indexReady ? index.slice(0, 6) : [];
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

  function toggleSelectedJob(job: JobIndexEntry) {
    setState((s) => toggleJob(s, job));
  }

  function removeSelectedJob(job: JobIndexEntry) {
    const focusTarget =
      selected.length === 1 ? popularLabelRef : selectedLabelRef;
    focusTarget.current?.focus();
    toggleSelectedJob(job);
  }

  function retryJobIndex() {
    popularLabelRef.current?.focus();
    retry();
  }

  function submitSelection() {
    router.push(jobsPath(canonicalSelection([...selectedSlugs])));
  }

  return (
    <div className="space-y-3 px-4 py-5 text-dark-primary sm:px-6">
      <CompareSearch
        id={id}
        inputRef={inputRef}
        index={index}
        indexReady={indexReady}
        atLimit={atLimit}
        query={query}
        candidates={candidates}
        expanded={expanded}
        activeJob={activeJob}
        activeId={activeId}
        noResults={noResults}
        setState={setState}
        onToggle={toggleSelectedJob}
      />

      <PopularJobs
        id={id}
        labelRef={popularLabelRef}
        indexError={index === "error"}
        indexReady={indexReady}
        popularJobs={popularJobs}
        selectedSlugs={selectedSlugs}
        atLimit={atLimit}
        onRetry={retryJobIndex}
        onToggle={toggleSelectedJob}
      />

      {selected.length > 0 && (
        <SelectedJobs
          id={id}
          labelRef={selectedLabelRef}
          selected={selected}
          onRemove={removeSelectedJob}
        />
      )}

      <CompareSubmit
        id={id}
        selectionAnnouncement={selectionAnnouncement}
        atLimit={atLimit}
        canCompare={canCompare}
        selectedCount={selected.length}
        onSubmit={submitSelection}
      />
    </div>
  );
}
