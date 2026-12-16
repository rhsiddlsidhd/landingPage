"use client";

import { LIME_FILLED_BUTTON } from "@/components/ui/button-styles";

export default function ResultError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-[43rem] px-6 py-12">
      <h1 className="text-2xl font-bold">결과를 불러오지 못했어요</h1>
      <p className="mt-2 text-dark-secondary">
        잠시 뒤 다시 시도하거나 다른 직업을 골라 보세요.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={retry}
          className={`${LIME_FILLED_BUTTON} cursor-pointer`}
        >
          다시 시도
        </button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Full navigation returns to the landing page's compare section. */}
        <a href="/#compare" className={LIME_FILLED_BUTTON}>
          다른 직업 고르기
        </a>
      </div>
    </main>
  );
}
