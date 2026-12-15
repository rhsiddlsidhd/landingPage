const INITIAL_CONSONANTS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const SYLLABLE_START = 0xac00;
const SYLLABLES_PER_INITIAL = 21 * 28;

// 공백을 포함한 완성형 한글 음절 이외의 문자는 그대로 둔다. NFD 입력도 같게 다루려고 NFC로 먼저 합친다.
export function toChosung(text: string): string {
  return text.normalize("NFC").replace(/[\uAC00-\uD7A3]/g, (syllable) => {
    const offset = syllable.charCodeAt(0) - SYLLABLE_START;
    return INITIAL_CONSONANTS[Math.floor(offset / SYLLABLES_PER_INITIAL)];
  });
}

// ADR-0010: 호환 자음만 입력한 경우 직업명 초성의 연속 부분 문자열을 검색한다.
export function matchesChosung(query: string, name: string): boolean {
  return /^[ㄱ-ㅎ]+$/.test(query) && toChosung(name).includes(query);
}
