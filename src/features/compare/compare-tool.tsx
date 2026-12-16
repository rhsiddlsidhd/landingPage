import { useId, useRef, useState } from "react";
import type { JobIndexEntry } from "@/lib/types";
import { CompareSearch } from "./compare-search";
import { initialCompareState, toggleJob } from "./compare-state";
import { CompareSubmit } from "./compare-submit";
import { PopularJobs } from "./popular-jobs";
import { SelectedJobs } from "./selected-jobs";
import { useJobIndex } from "./use-job-index";

export default function CompareTool() {
  const id = useId();
  const popularLabelRef = useRef<HTMLParagraphElement>(null);
  const selectedLabelRef = useRef<HTMLParagraphElement>(null);
  const [index, retry] = useJobIndex();
  const [state, setState] = useState(initialCompareState);
  const { selected } = state;

  function removeSelectedJob(job: JobIndexEntry) {
    const focusTarget =
      selected.length === 1 ? popularLabelRef : selectedLabelRef;
    focusTarget.current?.focus();
    setState((s) => toggleJob(s, job));
  }

  return (
    <div className="space-y-3 px-4 py-5 text-dark-primary sm:px-6">
      <CompareSearch id={id} state={state} setState={setState} index={index} />

      <PopularJobs
        id={id}
        labelRef={popularLabelRef}
        state={state}
        setState={setState}
        index={index}
        retry={retry}
      />

      {selected.length > 0 && (
        <SelectedJobs
          id={id}
          labelRef={selectedLabelRef}
          selected={selected}
          onRemove={removeSelectedJob}
        />
      )}

      <CompareSubmit id={id} state={state} />
    </div>
  );
}
