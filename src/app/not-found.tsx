import type { Metadata } from "next";

const title = "페이지를 찾을 수 없어요";

export const metadata: Metadata = {
  title,
  robots: { index: false },
};

export default function NotFound() {
  return (
    <main className="flex min-h-[calc(100svh-var(--site-header-height))] items-center bg-ink px-6 py-12 text-dark-primary">
      <div className="mx-auto w-full max-w-[40rem]">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-4">관심 있는 직업의 AI 영향도를 비교해 보세요.</p>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- A plain anchor keeps this page free of client imports. */}
        <a
          href="/#compare"
          className="mt-6 inline-flex min-h-[44px] items-center rounded-full border border-lime px-5 py-2 font-semibold text-lime underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:underline active:decoration-2"
        >
          직업 비교하기
        </a>
      </div>
    </main>
  );
}
