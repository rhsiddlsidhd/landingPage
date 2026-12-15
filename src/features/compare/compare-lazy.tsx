"use client";

import { NearViewport } from "@/components/lazy/near-viewport";

// Call import() again on retry to bypass React.lazy's cached rejection.
const loadCompareTool = () => import("./compare-tool");

// Begin loading when the slot is within 600px vertically of the viewport.
const compareRootMargin = "600px 0px";

export function CompareLazy() {
  return (
    <div className="mt-6 rounded-xl border border-light-secondary/20 bg-paper">
      <NearViewport
        loadComponent={loadCompareTool}
        rootMargin={compareRootMargin}
        // Reserved height for the tool. Issues that grow the tool must keep
        // its height at 360px width within this value or raise it (F-08).
        minHeight={240}
        statusText={{
          loading: "비교 도구를 다시 불러오는 중이에요.",
          error: "비교 도구를 불러오지 못했어요. 다시 시도 버튼을 눌러 주세요.",
        }}
        fallback={
          <p className="px-6 py-5 text-light-secondary">
            비교 도구를 불러오는 중이에요.
          </p>
        }
        renderError={(retry) => (
          <div className="space-y-3 px-6 py-5">
            <p className="text-light-secondary">
              비교 도구를 불러오지 못했어요.
            </p>
            <button
              type="button"
              onClick={retry}
              className="min-h-11 min-w-11 rounded-md bg-lime-deep px-4 font-semibold text-paper hover:bg-light-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-deep active:bg-light-primary/85"
            >
              다시 시도
            </button>
          </div>
        )}
      />
    </div>
  );
}
