export const threatStats = [
  {
    id: "A1",
    value: "약 4명 중 1명",
    description:
      "전 세계 일하는 사람의 24%가 생성형 AI에 노출된 직업에서 일해요. 노출이 가장 큰 4단계에 속한 사람은 전체의 3.3%예요.",
    caveat:
      '노출은 "AI가 일부 업무를 할 수 있다"는 뜻이에요. 일자리가 사라진다는 예측은 아니에요.',
    source: "Gmyrek 외(2025), ILO Working Paper 140, p.43–44",
  },
  {
    id: "A3",
    value: "51%",
    countTo: 51,
    suffix: "%",
    description:
      "국내 일자리의 51%가 AI 도입에 큰 영향을 받아요. AI가 일을 도와줄 여지가 큰 일자리 24%와, 그 여지가 작은 일자리 27%를 합친 숫자예요.",
    bar: {
      segments: [
        {
          label: "AI가 일을 도와줄 여지가 큰 일자리",
          value: 24,
          pattern: "solid",
        },
        { label: "도와줄 여지가 작은 일자리", value: 27, pattern: "stripes" },
        { label: "그 밖의 일자리", value: 49, pattern: "none" },
      ],
    },
    caveat: "두 그룹은 결과가 달라요. 51%가 모두 줄어든다는 뜻은 아니에요.",
    source:
      "오삼일 외, 「AI와 한국경제」, 한국은행 BOK 이슈노트 제2025-2호(2025), p.6",
  },
  {
    id: "A4",
    value: "94%",
    countTo: 94,
    suffix: "%",
    description:
      "2022년 6월부터 2026년 6월까지 청년(15~29세) 일자리가 28.5만 개 줄었어요. 그중 26.8만 개가 AI 노출이 큰 업종에서 줄었어요.",
    caveat:
      "노출이 큰 업종에 몰렸다는 뜻이지, AI가 원인이라는 뜻은 아니에요. 원래도 2022년에 청년 일자리의 62.4%가 이 업종에 있었어요.",
    source:
      "오삼일·오영식, 「청년고용 위축, AI 탓인가?」, 한국은행 BOK 이슈노트 제2026-19호(2026), p.7 (국민연금 가입자 기준)",
  },
] as const;

export const shiftStats = [
  {
    id: "B1",
    value: "+7,800만",
    description:
      "전 세계에서 2030년까지 일자리 1억 7,000만 개가 새로 생기고 9,200만 개가 사라져, 7,800만 개가 늘 것으로 예상돼요.",
    caveat: "기업 설문을 바탕으로 한 전망이고, AI만의 효과는 아니에요.",
    source: "World Economic Forum, Future of Jobs Report 2025, p.18",
  },
  {
    id: "B2",
    value: "1,100만 vs 900만",
    description:
      "전 세계에서 AI와 정보처리 기술은 일자리 1,100만 개를 만들고 900만 개를 대체할 것으로 예상돼요.",
    caveat: "두 숫자를 단순히 뺀 값이 순효과는 아니에요.",
    source: "World Economic Forum, Future of Jobs Report 2025, p.25",
  },
  {
    id: "B5",
    value: "+24.7만",
    description:
      "2023년 이후 3년간 국내에서 AI 노출이 큰 직업에서 일하는 사람이 24.7만 명 늘었어요.",
    caveat: "그중 80.8%가 수도권이에요. 늘어난 자리가 지역마다 고르지 않아요.",
    source:
      "김보성 외, 「AI와 지역 노동시장」, 한국은행 BOK 이슈노트 제2026-25호(2026), p.14",
  },
] as const;
