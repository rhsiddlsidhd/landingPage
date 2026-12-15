import assert from "node:assert/strict";
import { test } from "node:test";
import {
  chunkNames,
  findImportChunks,
  isEmptyHtml,
  isJobIndex,
  reachableChunks,
  uncoveredDynamicRoutes,
} from "./bundle-chunks.mjs";

test("empty HTML includes whitespace-only content", () => {
  assert.equal(isEmptyHtml(""), true);
  assert.equal(isEmptyHtml(" \t\r\n"), true);
  assert.equal(isEmptyHtml(" <p>No scripts</p>\n"), false);
});

test("a concrete page covers a dynamic route with the same segments", () => {
  assert.deepEqual(
    uncoveredDynamicRoutes(
      ["/vs/[pair]", "/[locale]/vs/[pair]"],
      ["/vs/doctor-vs-nurse", "/ko/vs/doctor-vs-nurse"],
    ),
    [],
  );
});

test("missing concrete result pages leave the dynamic route uncovered", () => {
  assert.deepEqual(
    uncoveredDynamicRoutes(
      ["/vs/[pair]", "/empty"],
      ["/", "/vs", "/vs/", "/vs/a/b", "/vs/[other]", "/jobs/doctor-vs-nurse"],
    ),
    ["/vs/[pair]"],
  );
});

test("manifest paths resolve to browser JavaScript chunks", () => {
  assert.deepEqual(
    chunkNames([
      "/_next/static/chunks/page.js",
      "static/chunks/shared/main.js",
      "https://cdn.example.com/assets/_next/static/chunks/cdn.js",
      "static/chunks/versioned.js?v=1#chunk",
      "static/chunks/fragment.js#chunk",
      "static/chunks/page.css",
      "static/chunks/theme.css?v=.js",
    ]),
    ["page.js", "shared/main.js", "cdn.js", "versioned.js", "fragment.js"],
  );
});

test("manifest paths reject JavaScript outside browser chunks", () => {
  for (const path of ["server/chunks/ssr/page.js", "assets/page.js?v=1"]) {
    assert.throws(() => chunkNames([path]), {
      message: `unexpected JavaScript chunk path ${path}`,
    });
  }
});

test("isJobIndex recognizes a JSON.parse string with escaped keys", () => {
  const source = String.raw`JSON.parse("[{\"aliases\":[],\"chosung\":\"ㄱ\",\"isco08\":\"2422\"}]")`;
  assert.equal(isJobIndex(source), true);
  assert.equal(isJobIndex(source.replace("isco08", "slug")), false);
  assert.equal(isJobIndex('{aliases:[],chosung:"ㄱ",isco08:"2422"}'), true);
});

test("findImportChunks keeps the chunks emitted for the matching import together", () => {
  const sources = new Map([
    [
      "lazy.js",
      'a.v(b=>Promise.all(["static/chunks/tool.js","static/chunks/shared.js"].map(b=>a.l(b))).then(()=>b(1)));' +
        'a.v(b=>Promise.all(["static/chunks/other.js"].map(b=>a.l(b))).then(()=>b(2)));',
    ],
    [
      "tool.js",
      'toolMarker;a.v(b=>Promise.all(["static/chunks/index.js"].map(b=>a.l(b))).then(()=>b(3)));',
    ],
    ["other.js", "otherMarker"],
    ["index.js", "indexMarker"],
    ["shared.js", ""],
  ]);
  const toolChunks = findImportChunks(["lazy.js"], sources, (source: string) =>
    source.includes("toolMarker"),
  );
  assert.deepEqual(toolChunks, ["tool.js", "shared.js"]);
  const isIndex = (source: string) => source.includes("indexMarker");
  assert.deepEqual(findImportChunks(toolChunks, sources, isIndex), [
    "index.js",
  ]);
  assert.equal(findImportChunks(["lazy.js"], sources, isIndex), undefined);
});

test("findImportChunks rejects ambiguous loader matches", () => {
  const sources = new Map([
    [
      "lazy.js",
      'a.v(b=>Promise.all(["static/chunks/one.js"].map(b=>a.l(b))).then(()=>b(1)));' +
        'a.v(b=>Promise.all(["static/chunks/two.js"].map(b=>a.l(b))).then(()=>b(2)));',
    ],
    ["one.js", "marker"],
    ["two.js", "marker"],
  ]);
  assert.equal(
    findImportChunks(
      ["lazy.js"],
      sources,
      (source: string) => source === "marker",
    ),
    undefined,
  );
});

test("reachableChunks follows deferred dependencies and visits each chunk once", () => {
  const sources = new Map([
    [
      "page.js",
      'load("static/chunks/shared.js");load("static/chunks/styles.css");',
    ],
    ["shared.js", "load('/assets/_next/static/chunks/search.js?v=1')"],
    ["search.js", 'load("static/chunks/page.js")'],
    ["unrelated.js", ""],
  ]);
  assert.deepEqual(
    [...reachableChunks(["page.js", "shared.js"], sources)],
    ["page.js", "shared.js", "search.js"],
  );
  assert.throws(
    () =>
      reachableChunks(
        ["page.js"],
        new Map([["page.js", sources.get("page.js")]]),
      ),
    /missing chunk shared\.js/,
  );
});
