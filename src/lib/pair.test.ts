import assert from "node:assert/strict";
import { test } from "node:test";

import {
  canonicalPair,
  isSlug,
  jobsPath,
  parsePair,
  resultsPath,
} from "./pair.ts";

const known = new Set(["developer", "nurse", "web-designer", "writer"]);

for (const slugs of [
  ["nurse"],
  ["developer", "nurse"],
  ["developer", "nurse", "web-designer"],
]) {
  const raw = slugs.join("-vs-");
  test(`parsePair accepts ${slugs.length} known slugs in canonical order`, () => {
    assert.deepEqual(parsePair(raw, known), {
      ok: true,
      slugs,
      canonical: raw,
      isCanonical: true,
    });
    const query = slugs.join(",");
    assert.deepEqual(parsePair(query, known, "query"), parsePair(raw, known));
    assert.equal(jobsPath(raw), `/jobs?j=${query}`);
    assert.equal(resultsPath(raw), `/results/${raw}`);
  });
}

test("parsePair returns the canonical internal segment for either format", () => {
  assert.deepEqual(parsePair(" nurse, developer ", known, "query"), {
    ok: true,
    slugs: ["nurse", "developer"],
    canonical: "developer-vs-nurse",
    isCanonical: false,
  });
  assert.deepEqual(parsePair("nurse-vs-developer", known), {
    ok: true,
    slugs: ["nurse", "developer"],
    canonical: "developer-vs-nurse",
    isCanonical: false,
  });
  assert.deepEqual(parsePair("nurse-vs-developer-vs-web-designer", known), {
    ok: true,
    slugs: ["nurse", "developer", "web-designer"],
    canonical: "developer-vs-nurse-vs-web-designer",
    isCanonical: false,
  });
});

for (const [raw, reason] of [
  ["developer-vs-nurse-vs-web-designer-vs-writer", "count"],
  ["missing-vs-developer-vs-developer-vs-nurse", "count"],
  ["developer-vs-nurse-vs-web-designer-vs-writer-vs-missing", "count"],
  ["nurse-vs-nurse", "duplicate"],
  ["missing-vs-nurse-vs-nurse", "duplicate"],
  ["developer-vs-missing", "unknown-slug"],
  ["", "malformed"],
  ["Developer-vs-nurse", "malformed"],
  ["developer-vs-", "malformed"],
  ["-vs-nurse", "malformed"],
  ["developer-vs--vs-nurse", "malformed"],
  ["a--b", "malformed"],
  ["developer-vs-web_designer", "malformed"],
  ["developer-vs-%6Eurse", "malformed"],
  ["developer-vs-nurse\n", "malformed"],
  ["vs-vs-nurse", "malformed"],
  ["developer-vs-nurse-vs-writer-vs-Bad", "malformed"],
]) {
  test(`parsePair rejects ${JSON.stringify(raw)} as ${reason}`, () => {
    assert.deepEqual(parsePair(raw, known), { ok: false, reason });
  });
}

for (const [raw, reason] of [
  ["", "malformed"],
  ["developer,,nurse", "malformed"],
  ["developer-vs-nurse", "malformed"],
  ["developer,nurse,web-designer,writer", "count"],
  ["nurse, nurse", "duplicate"],
  ["missing", "unknown-slug"],
]) {
  test(`rejects query ${JSON.stringify(raw)} as ${reason}`, () => {
    assert.deepEqual(parsePair(raw, known, "query"), { ok: false, reason });
  });
}

test("isSlug reserves only whole vs tokens", () => {
  for (const slug of ["devs", "vs2", "web-designer", "2d-artist"]) {
    assert.equal(isSlug(slug), true);
  }
  for (const slug of ["vs", "vs-nurse", "nurse-vs", "nurse-vs-writer"]) {
    assert.equal(isSlug(slug), false);
  }
});

test("canonicalPair sorts by code unit without changing the input", () => {
  const slugs = ["job-2", "job-10", "2d-artist"].filter(isSlug);
  assert.equal(canonicalPair(slugs), "2d-artist-vs-job-10-vs-job-2");
  assert.deepEqual(slugs, ["job-2", "job-10", "2d-artist"]);
});
