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
