import { useRouter } from "next/navigation";
import { canonicalSelection, jobsPath } from "@/lib/pair";
import {
  getSelectedSlugs,
  isAtLimit,
  type CompareState,
} from "./compare-state";
import { actionButton } from "./compare-styles";

interface CompareSubmitProps {
  id: string;
  state: CompareState;
}

export function CompareSubmit({ id, state }: CompareSubmitProps) {
  const router = useRouter();
  const { selected, selectionAnnouncement } = state;
  const selectedCount = selected.length;
  const canCompare = selectedCount >= 1;
  const atLimit = isAtLimit(state);

  return (
    <div>
      <p role="status" className="sr-only">
        {selectionAnnouncement}
      </p>
      <p
        id={`${id}-selection-status`}
        aria-live="polite"
        className="min-h-6 text-dark-secondary"
      >
        {atLimit
          ? "직업은 최대 3개까지 고를 수 있어요."
          : !canCompare
            ? "직업을 1개 이상 골라 주세요."
            : ""}
      </p>
      <button
        type="button"
        disabled={!canCompare}
        aria-describedby={!canCompare ? `${id}-selection-status` : undefined}
        onClick={() =>
          router.push(
            jobsPath(canonicalSelection([...getSelectedSlugs(state)])),
          )
        }
        className={`mt-2 w-full sm:w-auto ${actionButton}`}
      >
        {selectedCount === 1 ? "결과 보기" : "비교하기"}
      </button>
    </div>
  );
}
