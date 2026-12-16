import { actionButton } from "./compare-styles";

interface CompareSubmitProps {
  id: string;
  selectionAnnouncement: string;
  atLimit: boolean;
  canCompare: boolean;
  selectedCount: number;
  onSubmit: () => void;
}

export function CompareSubmit({
  id,
  selectionAnnouncement,
  atLimit,
  canCompare,
  selectedCount,
  onSubmit,
}: CompareSubmitProps) {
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
        onClick={onSubmit}
        className={`mt-2 w-full sm:w-auto ${actionButton}`}
      >
        {selectedCount === 1 ? "결과 보기" : "비교하기"}
      </button>
    </div>
  );
}
