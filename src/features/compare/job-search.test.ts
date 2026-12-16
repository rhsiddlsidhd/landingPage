import assert from "node:assert/strict";
import { test } from "node:test";
import jobsIndex from "../../data/jobs-index.json" with { type: "json" };
import { isSlug } from "../../lib/pair.ts";
import type { JobIndexEntry } from "../../lib/types.ts";
import { objectParticle, searchJobs } from "./job-search.ts";

const jobs = jobsIndex.flatMap((job) =>
  isSlug(job.slug) ? [{ ...job, slug: job.slug }] : [],
);
const noneSelected = new Set<string>();

test("chooses the object particle based on the last character", () => {
  assert.equal(objectParticle("연구원"), "을");
  assert.equal(objectParticle("간호사"), "를");
  assert.equal(objectParticle("영상PD"), "를");
});

test("treats the Hangul syllable range edges and empty names like before", () => {
  assert.equal(objectParticle("가"), "를");
  assert.equal(objectParticle("힣"), "을");
  assert.equal(objectParticle("요원7"), "를");
  assert.equal(objectParticle(""), "를");
});

test("matches job names, aliases, and Hangul initials", () => {
  for (const query of ["간호", "호사", "rn", "ㄱㅎㅅ", "  ㄱ ㅎ ㅅ  "]) {
    assert.ok(
      searchJobs(jobs, query, noneSelected).some(
        ({ slug }) => slug === "nurse",
      ),
      query,
    );
  }
});

test("ignores spaces in initial-consonant queries and Latin letter case", () => {
  for (const query of [
    "ㅅㅍㅌㅇㅇㄱㅂㅈ",
    "ㄱㅂㅈ",
    "ㅅㅍㅌㅇㅇ ㄱㅂㅈ",
    "  sw 엔지니어  ",
    "SW 엔지",
  ]) {
    assert.ok(
      searchJobs(jobs, query, noneSelected).some(
        ({ slug }) => slug === "software-developer",
      ),
      query,
    );
  }
});

test("matches job names and initials across separators and Latin letter case", () => {
  const cases = [
    [
      "secondary-teacher",
      ["ㅈㄱㄷㄱㅅ", "ㅈ·ㄱㄷ", "ㅈ‧ㄱㄷ", "중고등교사", "중고등 교사"],
    ],
    ["software-developer", ["소프트웨어개발자"]],
    ["hairdresser", ["헤어디자이너"]],
    ["video-producer", ["ㅇㅅPD", "영상pd"]],
  ] as const;

  for (const [expectedSlug, queries] of cases) {
    for (const query of queries) {
      assert.equal(
        searchJobs(jobs, query, noneSelected)[0]?.slug,
        expectedSlug,
        query,
      );
    }
  }
});

test("returns no matches for blank queries, unmatched text, and selected jobs", () => {
  for (const query of ["", " \t  ", " · ", "없는 직업", "ㄱ호ㅅ"]) {
    assert.deepEqual(searchJobs(jobs, query, noneSelected), [], query);
  }
  assert.deepEqual(searchJobs(jobs, "RN", new Set(["nurse"])), []);
  assert.equal(
    searchJobs(jobs, "개발자", new Set(["software-developer"])).some(
      ({ slug }) => slug === "software-developer",
    ),
    false,
  );
});

test("ranks exact names and aliases ahead of prefixes and substrings, then by popularity", () => {
  const fixtures: JobIndexEntry[] = [
    // Least popular within the prefix tier.
    { ...jobs[0], name: "간호 상담사", aliases: [], popularRank: 99 },
    { ...jobs[1], name: "병원 간호사", aliases: [], popularRank: 1 },
    { ...jobs[2], name: "간호", aliases: ["간호"], popularRank: 20 },
    {
      ...jobs[3],
      name: "방문 간호사",
      aliases: ["간호 전문가"],
      popularRank: 4,
    },
    { ...jobs[4], name: "방문 지원 인력", aliases: ["간·호"], popularRank: 10 },
  ];

  assert.deepEqual(searchJobs(fixtures, "간호", noneSelected), [
    fixtures[4],
    fixtures[2],
    fixtures[3],
    fixtures[0],
    fixtures[1],
  ]);
});

test("ranks initial-consonant prefixes before internal matches", () => {
  const fixtures = [
    { ...jobs[0], chosung: "ㅅㅍㅌㅇㅇ ㄱㅂㅈ" },
    { ...jobs[1], chosung: "ㄱㅂㅈ ㄱㅅ" },
  ];

  assert.deepEqual(searchJobs(fixtures, "ㄱㅂ", noneSelected), [
    fixtures[1],
    fixtures[0],
  ]);
});
