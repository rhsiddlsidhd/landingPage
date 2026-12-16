import {
  formatImpact,
  getImpactLabel,
  SUMMARY_BASIS_NOTE,
  TASK_BLOCK_FOOTNOTE,
} from "@/lib/impact-label";
import type { JobDetail } from "@/lib/types";
import { ShareActions } from "../share-button";
import { getSameIscoPairs } from "./same-isco-pairs";

function JobCard({ job }: { job: JobDetail }) {
  return (
    <article
      aria-labelledby={`${job.slug}-name`}
      className="min-w-0 rounded-2xl border border-paper/15 bg-paper/5 p-4 sm:p-6"
    >
      <h2 id={`${job.slug}-name`} className="text-2xl font-bold">
        {job.name}
      </h2>
      <div className="mt-4">
        <p className="font-medium">요약 영향도</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
          <span className="text-4xl font-bold text-lime tabular-nums">
            {formatImpact(job.summaryImpact)}
          </span>
          <span className="font-semibold">
            {getImpactLabel(job.summaryImpact).label}
          </span>
        </p>
        <p className="mt-1 text-dark-secondary">{SUMMARY_BASIS_NOTE}</p>
      </div>
      <h3 className="mt-6 border-t border-paper/15 pt-4 text-lg font-semibold">
        업무 블록
      </h3>
      <ol
        role="list"
        aria-describedby="task-block-footnote"
        className="mt-3 space-y-3"
      >
        {job.tasks.map(({ label, impact }) => (
          <li key={label} className="rounded-lg bg-ink/70 p-3">
            <p>{label}</p>
            <p className="mt-2 flex flex-wrap gap-x-2 text-dark-secondary">
              <span className="font-semibold text-dark-primary tabular-nums">
                {formatImpact(impact)}
              </span>
              <span>{getImpactLabel(impact).label}</span>
            </p>
          </li>
        ))}
      </ol>
    </article>
  );
}

export function CompareResult({
  jobs,
  shareUrl,
  shareTitle,
}: {
  jobs: readonly JobDetail[];
  shareUrl: string;
  shareTitle: string;
}) {
  const sameIscoPairs = getSameIscoPairs(jobs);
  const single = jobs.length === 1;
  const columns = single
    ? "grid-cols-1"
    : jobs.length === 3
      ? "md:grid-cols-2 xl:grid-cols-3"
      : "md:grid-cols-2";

  return (
    <main
      className={`mx-auto ${single ? "max-w-2xl" : "max-w-7xl"} px-4 py-8 wrap-anywhere sm:px-6 sm:py-12`}
    >
      <h1 className="text-3xl font-bold sm:text-4xl">
        {single ? shareTitle : "직업별 AI 영향도 비교"}
      </h1>
      <ShareActions url={shareUrl} title={shareTitle}>
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Full navigation keeps the result body free of client JS. */}
        <a
          href="/#compare"
          className="inline-flex min-h-11 min-w-11 items-center rounded-lg border border-lime bg-transparent px-4 font-semibold text-lime hover:bg-lime/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime active:bg-lime/20"
        >
          {single ? "다른 직업 고르기" : "다른 직업 비교하기"}
        </a>
      </ShareActions>
      {sameIscoPairs.length > 0 && (
        <ul className="mt-6 space-y-2 rounded-lg border border-paper/15 p-4">
          {sameIscoPairs.map(([job, other]) => (
            <li key={`${job.slug}/${other.slug}`}>
              <strong>{`${job.name} · ${other.name}`}</strong>
              {": "}
              <span>같은 직업군으로 분류돼 점수가 같아요</span>
            </li>
          ))}
        </ul>
      )}
      <div className={`mt-6 grid items-start gap-4 ${columns}`}>
        {jobs.map((job) => (
          <JobCard key={job.slug} job={job} />
        ))}
      </div>
      <p id="task-block-footnote" className="mt-4 text-dark-secondary">
        업무 블록 영향도 라벨 · {TASK_BLOCK_FOOTNOTE}
      </p>
      <section
        aria-labelledby="result-sources"
        className="mt-8 max-w-[48rem] space-y-3 border-t border-paper/15 pt-6 text-dark-secondary"
      >
        <h2 id="result-sources" className="text-xl font-bold text-dark-primary">
          출처와 점수 해석
        </h2>
        <p>
          <a
            href="https://www.ilo.org/sites/default/files/2025-05/WP140_web.pdf"
            className="inline-block min-h-11 py-2.5 text-dark-primary underline underline-offset-4 hover:text-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime active:text-lime"
          >
            ILO Working Paper 140 (Gmyrek et al., 2025)
          </a>{" "}
          ·{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            className="inline-block min-h-11 py-2.5 text-dark-primary underline underline-offset-4 hover:text-lime focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime active:text-lime"
          >
            CC BY 4.0
          </a>
        </p>
        <p>
          업무 문장은 원문을 한국어로 번역한 것이며, ILO는 이 번역을 작성하거나
          검토하거나 승인하지 않았어요. 번역 내용과 정확성에 대한 책임은
          번역자에게 있어요.
        </p>
        <p>
          점수는 각 업무가 생성형 AI에 기술적으로 노출될 잠재력을 보여 줘요.
          일자리가 줄어들지 예측하는 수치는 아니에요.
        </p>
      </section>
    </main>
  );
}
