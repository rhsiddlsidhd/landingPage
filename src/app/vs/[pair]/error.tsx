"use client";

export default function ResultError({ retry }: { retry: () => void }) {
  return (
    <main className="mx-auto max-w-[43rem] px-6 py-12">
      <h1 className="text-2xl font-bold">비교 결과를 불러오지 못했어요</h1>
      <p className="mt-2 text-dark-secondary">
        잠시 뒤 다시 시도하거나 다른 직업을 비교해 보세요.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={retry}
          className="inline-flex min-h-11 min-w-11 cursor-pointer items-center rounded-lg bg-lime px-4 font-semibold text-ink hover:bg-lime/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:bg-lime/80"
        >
          다시 시도
        </button>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Full navigation returns to the landing page's compare section. */}
        <a
          href="/#compare"
          className="inline-flex min-h-11 min-w-11 items-center rounded-lg bg-lime px-4 font-semibold text-ink hover:bg-lime/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:bg-lime/80"
        >
          다른 직업 비교하기
        </a>
      </div>
    </main>
  );
}
