import assert from "node:assert/strict";
import { test } from "node:test";

import { matchesChosung, toChosung } from "./hangul.ts";

test("toChosung converts precomposed Hangul syllables", () => {
  assert.equal(toChosung("개발자"), "ㄱㅂㅈ");
  assert.equal(toChosung("빵"), "ㅃ");
  assert.equal(toChosung("가힣"), "ㄱㅎ");
});

test("toChosung preserves spaces and other characters", () => {
  assert.equal(toChosung("AI 개발자 2급! ㄲ🙂"), "AI ㄱㅂㅈ 2ㄱ! ㄲ🙂");
});

test("matchesChosung finds contiguous substrings of the name's initials", () => {
  assert.equal(matchesChosung("ㄱㅎㅅ", "간호사"), true);
  assert.equal(matchesChosung("ㅎㅅ", "간호사"), true);
  assert.equal(matchesChosung("ㄱㅅ", "간호사"), false);
  assert.equal(matchesChosung("ㅃ", "빵"), true);
});

test("matchesChosung requires a nonempty compatibility consonant query", () => {
  for (const query of [
    "",
    "간호사",
    "ㄱ호",
    "ㄱ ㅎ",
    "ㄱ\n",
    "ᄀ",
    "ㅏ",
    "AI",
  ]) {
    assert.equal(
      matchesChosung(query, "간호사 간호사 ㄱ ㅎ ㄱ\n ᄀ ㅏ AI"),
      false,
    );
  }
});

test("matchesChosung finds NFD-encoded names", () => {
  assert.equal(matchesChosung("ㄱㅎㅅ", "간호사".normalize("NFD")), true);
});
