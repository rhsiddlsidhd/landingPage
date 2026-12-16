import assert from "node:assert/strict";
import { test } from "node:test";
import sceneChunks from "./fixtures/bundle/scene-chunks.json" with { type: "json" };
import {
  chunkNames,
  findImportChunks,
  isEmptyHtml,
  isJobIndex,
  lazyChunkFailures,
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
      ["/results/[pair]", "/[locale]/results/[pair]"],
      ["/results/doctor-vs-nurse", "/ko/results/doctor-vs-nurse"],
    ),
    [],
  );
});

test("missing concrete result pages leave the dynamic route uncovered", () => {
  assert.deepEqual(
    uncoveredDynamicRoutes(
      ["/results/[pair]", "/empty"],
      [
        "/",
        "/results",
        "/results/",
        "/results/a/b",
        "/results/[other]",
        "/jobs/doctor-vs-nurse",
      ],
    ),
    ["/results/[pair]"],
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

test("accepts distinct lazy GSAP and three chunks", () => {
  const sources = new Map(Object.entries(sceneChunks));
  const firstLoad = new Set(["landing.js"]);
  const sizes = new Map([
    ["gsap.js", 45],
    ["three.js", 300],
  ]);
  assert.deepEqual(lazyChunkFailures(sources, sizes, firstLoad, 300), []);
});

test("enforces the gzip limit for each lazy scene chunk", () => {
  const sources = new Map(Object.entries(sceneChunks));
  const firstLoad = new Set(["landing.js"]);
  const sizes = new Map([
    ["gsap.js", 301],
    ["three.js", 302],
  ]);
  assert.deepEqual(lazyChunkFailures(sources, sizes, firstLoad, 300), [
    "lazy chunk gsap.js: 301.0 KB / 300 KB",
    "lazy chunk three.js: 302.0 KB / 300 KB",
  ]);
});

test("reports fused, eager, and missing scene chunks", () => {
  const sources = new Map(Object.entries(sceneChunks));
  const firstLoad = new Set(["landing.js", "gsap.js"]);
  const sizes = new Map([
    ["gsap.js", 45],
    ["three.js", 240],
  ]);
  assert.deepEqual(lazyChunkFailures(sources, sizes, firstLoad, 300), [
    "scene chunk gsap.js is loaded on first view",
  ]);

  sources.set("gsap.js", sceneChunks["gsap.js"] + sceneChunks["three.js"]);
  sources.delete("three.js");
  assert.deepEqual(
    lazyChunkFailures(sources, sizes, new Set(["landing.js"]), 300),
    ["gsap.js contains GSAP and three"],
  );

  sources.delete("gsap.js");
  assert.deepEqual(lazyChunkFailures(sources, sizes, firstLoad, 300), [
    "could not identify a GSAP chunk",
    "could not identify a three chunk",
  ]);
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
