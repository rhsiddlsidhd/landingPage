import assert from "node:assert/strict";
import { test } from "node:test";

import { toChosung } from "./hangul.ts";

test("toChosung converts precomposed Hangul syllables", () => {
  assert.equal(toChosung("개발자"), "ㄱㅂㅈ");
  assert.equal(toChosung("빵"), "ㅃ");
  assert.equal(toChosung("가힣"), "ㄱㅎ");
});

test("toChosung preserves spaces and other characters", () => {
  assert.equal(toChosung("AI 개발자 2급! ㄲ🙂"), "AI ㄱㅂㅈ 2ㄱ! ㄲ🙂");
});

test("toChosung composes NFD-encoded names first", () => {
  assert.equal(toChosung("간호사".normalize("NFD")), "ㄱㅎㅅ");
});
