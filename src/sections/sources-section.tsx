import { CompareCta } from "@/components/ui/compare-cta";

const sourceLinkClass =
  "inline-block min-h-11 max-w-full py-2.5 text-light-primary underline underline-offset-4 hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:bg-ink/10";

const originalSources = [
  {
    label: "ILO Working Paper 140 (PDF)",
    href: "https://www.ilo.org/sites/default/files/2025-05/WP140_web.pdf",
  },
  {
    label: "한국은행 BOK 이슈노트 제2025-2호 「AI와 한국경제」",
    href: "https://www.bok.or.kr/portal/bbs/P0002353/view.do?nttId=10089704&menuNo=200433",
  },
  {
    label: "한국은행 BOK 이슈노트 제2026-19호 「청년고용 위축, AI 탓인가?」",
    href: "https://www.bok.or.kr/portal/bbs/P0002353/view.do?menuNo=200433&nttId=11063845",
  },
  {
    label: "한국은행 BOK 이슈노트 제2026-25호 「AI와 지역 노동시장」",
    href: "https://www.bok.or.kr/portal/bbs/P0002353/view.do?nttId=11064752&menuNo=200433",
  },
  {
    label: "World Economic Forum, Future of Jobs Report 2025 (PDF)",
    href: "https://www3.weforum.org/docs/WEF_Future_of_Jobs_Report_2025.pdf",
  },
];

export function SourcesSection() {
  return (
    <section
      id="sources"
      aria-labelledby="sources-heading"
      className="min-h-svh bg-paper px-6 py-12 text-base text-light-primary"
    >
      <div className="section-reveal mx-auto max-w-[40rem]">
        <h2 id="sources-heading" className="text-3xl font-bold break-keep">
          이 숫자들, 어디서 왔을까?
        </h2>
        <div className="mt-8 space-y-4 text-light-secondary">
          <h3 className="text-xl font-bold text-light-primary">출처</h3>
          <p>
            직업별 AI 영향도: Gmyrek, P., Berg, J., Kamiński, K., Konopczyński,
            F., Ładna, A., Nafradi, B., Rosłaniec, K., Troszyński, M. 2025.{" "}
            <cite>
              Generative AI and Jobs: A Refined Global Index of Occupational
              Exposure
            </cite>
            , ILO Working Paper 140 (Geneva, ILO).{" "}
            <a
              href="https://doi.org/10.54394/HETP0387"
              className={sourceLinkClass}
            >
              https://doi.org/10.54394/HETP0387
            </a>{" "}
            ·{" "}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              className={sourceLinkClass}
            >
              CC BY 4.0
            </a>
          </p>
          <p>
            변경 표시: 업무 설명을 한국어로 옮기고, 한국 직업 이름을 ISCO-08
            코드 하나에 연결했어요. 점수에는 평균 점수 기준의 표시용 라벨을
            붙였어요.
          </p>
          <p>ILO 면책 문구(원문과 번역):</p>
          <blockquote className="space-y-3 border-s-2 border-ink/15 ps-4">
            <p lang="en">
              This is an adaptation of a copyrighted work of the International
              Labour Organization (ILO). This adaptation has not been prepared,
              reviewed or endorsed by the ILO and should not be considered an
              official ILO adaptation. The ILO disclaims all responsibility for
              its content and accuracy. Responsibility rests solely with the
              author(s) of the adaptation.
            </p>
            <p>
              이 페이지는 국제노동기구(ILO) 저작물을 각색한 것이에요. ILO가
              만들거나 검토하거나 승인하지 않았고, ILO 공식 각색물이 아니에요.
              내용과 정확성의 책임은 각색한 사람에게 있어요.
            </p>
          </blockquote>
          <p>
            섹션 1~2 통계 출처는 각 카드에 적은 대로예요. 한국은행 자료는
            한국은행의 공식 견해가 아니라 집필자 개인의 견해예요.
          </p>
          <div>
            <p className="font-semibold text-light-primary">원문 링크</p>
            <ul className="list-disc space-y-4 ps-5 leading-relaxed">
              {originalSources.map(({ href, label }) => (
                <li key={href}>
                  {/* Inline links keep the bullet on the first line; padding keeps the 44px target. */}
                  <a
                    href={href}
                    className="inline py-3.5 text-light-primary underline underline-offset-4 [box-decoration-break:clone] hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:bg-ink/10"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-8 space-y-4 text-light-secondary">
          <h3 className="text-xl font-bold text-light-primary">방법론</h3>
          <p>
            AI 영향도는 ILO 연구진이 직업마다 업무를 나누고, 생성형 AI가 각
            업무를 해낼 수 있는 정도를 0~1 사이 점수로 매긴 값이에요. 이
            사이트는 학생들이 많이 꿈꾸는 직업 50개를 국제표준직업분류(ISCO-08)
            코드에 하나씩 연결해 점수를 가져왔어요. 직업 요약 점수는 업무 점수의
            평균이고, 라벨은 평균 점수 기준으로 4단계로 나눴어요.
          </p>
          <p>
            이 점수는 기술적으로 가능한 정도예요. 일자리가 사라질 확률이나 미래
            예측이 아니에요. 업무 블록 라벨도 같은 경계를 쓴 표시용 구간이고,
            ILO가 정한 구간은 아니에요.
          </p>
        </div>
        <div className="mt-8 space-y-4 text-light-secondary">
          <h3 className="text-xl font-bold text-light-primary">
            자주 묻는 질문
          </h3>
          <div>
            <h4 className="font-semibold text-light-primary">
              영향도가 높으면 그 직업은 없어지나요?
            </h4>
            <p className="mt-1">
              아니요. 영향도는 지금 기술로 그 업무를 할 수 있는 정도이지,
              일자리가 사라질 확률이 아니에요. 실제로 쓰일지는 비용, 규제,
              사람들이 받아들이는지에 따라 달라요.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-light-primary">
              왜 내 직업이 목록에 없나요?
            </h4>
            <p className="mt-1">
              교육부·한국직업능력연구원의 학생 희망 직업 순위를 바탕으로 50개를
              골랐어요. ILO 자료에 점수가 없거나, 방문자가 떠올리는 일과 국제
              분류의 업무가 크게 다르면 넣지 않았어요.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-light-primary">
              점수 0.4는 40% 확률로 대체된다는 뜻인가요?
            </h4>
            <p className="mt-1">
              아니요. 생성형 AI가 그 업무를 해낼 수 있는 정도를 0~1로 나타낸
              값이에요. 확률이 아니에요.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-light-primary">
              한국 상황과 맞나요?
            </h4>
            <p className="mt-1">
              점수는 전 세계 공통 기준이에요. 같은 직업이라도 나라와 회사마다
              맡는 업무가 달라서, 한국에서 실제로 하는 일과 차이가 있을 수
              있어요.
            </p>
          </div>
        </div>
        <div className="mt-6">
          <CompareCta tone="light">다른 직업도 비교해 봐</CompareCta>
        </div>
      </div>
    </section>
  );
}
