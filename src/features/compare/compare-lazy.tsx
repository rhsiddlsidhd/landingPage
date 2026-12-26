"use client";

import { NearViewport } from "@/components/lazy/near-viewport";

// Call import() again on retry to bypass React.lazy's cached rejection.
const loadCompareTool = () => import("./compare-tool");

// Begin loading when the slot is within 600px vertically of the viewport.
const compareRootMargin = "600px 0px";

export function CompareLazy() {
  return (
    <div className="mt-6 rounded-xl border border-dark-secondary/40 bg-ink">
      <NearViewport
        loadComponent={loadCompareTool}
        rootMargin={compareRootMargin}
        // Reserve the initial tool height at 360px viewport width (ADR-0005).
        minHeight={420}
        statusText={{
          loading: "비교 도구를 다시 불러오는 중이에요.",
          error: "비교 도구를 불러오지 못했어요. 다시 시도 버튼을 눌러 주세요.",
        }}
        fallback={
          <p className="px-4 py-5 text-dark-secondary sm:px-6">
            비교 도구를 불러오는 중이에요.
          </p>
        }
        renderError={(retry) => (
          <div className="space-y-3 px-4 py-5 sm:px-6">
            <p className="text-dark-secondary">
              비교 도구를 불러오지 못했어요.
            </p>
            <button
              type="button"
              onClick={retry}
              className="min-h-11 min-w-11 rounded-md bg-lime px-4 font-semibold text-ink hover:bg-lime/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime active:bg-lime/80"
            >
              다시 시도
            </button>
          </div>
        )}
      />
    </div>
  );
}
