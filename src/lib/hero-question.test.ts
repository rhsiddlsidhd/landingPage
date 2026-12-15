import assert from "node:assert/strict";
import { test } from "node:test";
import { HERO_QUESTION } from "./hero-question.ts";

test("keeps the hero question text and its two OG lines", () => {
  assert.equal(
    HERO_QUESTION.join(" "),
    "네가 꿈꾸는 직업, 10년 뒤에도 있을까?",
  );
  assert.deepEqual(HERO_QUESTION, ["네가 꿈꾸는 직업,", "10년 뒤에도 있을까?"]);
});
