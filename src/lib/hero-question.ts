export const HERO_QUESTION_HEAD = "네가 꿈꾸는 직업,";
export const HERO_YEARS = "10";
export const HERO_QUESTION_TAIL = "년 뒤에도 있을까?";

export const HERO_QUESTION = [
  HERO_QUESTION_HEAD,
  `${HERO_YEARS}${HERO_QUESTION_TAIL}`,
] as const;
