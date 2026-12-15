import assert from "node:assert/strict";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";

import { buildData, writeData } from "./build-data.ts";
import { checkDataSources, parseCsv, readDataSources } from "./data-lib.ts";

const fixture = new URL("./fixtures/data/", import.meta.url);

test("CSV preserves commas, escaped quotes and embedded CR/LF", () => {
  assert.deepEqual(
    parseCsv(
      '\uFEFFa,b\r\n"first,\rsecond\r\nthird\n""quoted""",\r\nlast,value',
    ),
    [
      ["a", "b"],
      ['first,\rsecond\r\nthird\n"quoted"', ""],
      ["last", "value"],
    ],
  );
  assert.throws(() => parseCsv('"closed"junk,x\n'), /Invalid CSV field/);
});

test("readDataSources normalizes CSV score noise and rejects empty scores in validation", (t) => {
  const temp = mkdtempSync(join(tmpdir(), "landing-page-read-data-"));
  t.after(() => rmSync(temp, { recursive: true }));
  cpSync(fixture, temp, { recursive: true });
  const root = pathToFileURL(temp + sep);
  const raw = new URL("raw/Final_Scores_ISCO08_Gmyrek_et_al_2025.csv", root);
  const csv = readFileSync(raw, "utf8")
    .replace(",0.75,0.61", ",0.36499999999999999,0.61")
    .replace(",0.25,0.61", ",0.6000000000000001,0.61")
    .replace(",0.9,0.61", ",,0.61");
  writeFileSync(raw, csv);

  const sources = readDataSources(root);
  assert.deepEqual(checkDataSources(sources), [
    "Raw CSV: impact for 2512-3 must be a number in [0, 1]",
  ]);
  assert.equal(sources.rawTasks[0].impact, 0.365);
  assert.equal(sources.rawTasks[1].impact, 0.6);
  assert.ok(Number.isNaN(sources.rawTasks[3].impact));
});

test("buildData produces the expected JSON shape and identical bytes across builds", (t) => {
  const temp = mkdtempSync(join(tmpdir(), "landing-page-build-data-"));
  t.after(() => rmSync(temp, { recursive: true }));
  const first = join(temp, "first");
  const second = join(temp, "second");
  const sources = readDataSources(fixture);

  const original = structuredClone(sources);
  writeData(buildData(sources), first);
  writeData(buildData(sources), second);
  assert.deepEqual(sources, original);

  const filenames = ["alpha.json", "beta.json", "zeta.json"];
  assert.deepEqual(readdirSync(join(first, "jobs")).sort(), filenames);
  assert.deepEqual(readdirSync(join(second, "jobs")).sort(), filenames);
  for (const path of [
    "jobs-index.json",
    ...filenames.map((name) => join("jobs", name)),
  ]) {
    const bytes = readFileSync(join(first, path));
    assert.deepEqual(bytes, readFileSync(join(second, path)), path);
    assert.ok(!bytes.includes(13), path);
    const json = bytes.toString("utf8");
    assert.equal(json, JSON.stringify(JSON.parse(json), null, 2) + "\n");
  }

  assert.deepEqual(
    JSON.parse(readFileSync(join(first, "jobs-index.json"), "utf8")),
    [
      {
        slug: "alpha",
        name: "개발자",
        aliases: ["프로그래머", "코더"],
        chosung: "ㄱㅂㅈ",
        field: "개발",
        isco08: "2512",
        popularRank: 1,
      },
      {
        slug: "beta",
        name: "웹 개발자",
        aliases: ["웹 엔지니어"],
        chosung: "ㅇ ㄱㅂㅈ",
        field: "개발",
        isco08: "2512",
        popularRank: 2,
      },
      {
        slug: "zeta",
        name: "백엔드 개발자",
        aliases: ["서버 개발자"],
        chosung: "ㅂㅇㄷ ㄱㅂㅈ",
        field: "개발",
        isco08: "2512",
        popularRank: 3,
      },
    ],
  );
  assert.deepEqual(
    JSON.parse(readFileSync(join(first, "jobs", "alpha.json"), "utf8")),
    {
      slug: "alpha",
      name: "개발자",
      isco08: "2512",
      summaryImpact: 0.61,
      tasks: [
        { label: "소프트웨어를 설계한다", impact: 0.9 },
        { label: "테스트 코드와 기능 코드를 작성한다", impact: 0.75 },
        { label: "코드를 검토한다", impact: 0.75 },
        { label: "테스트를 실행한다", impact: 0.25 },
      ],
      sameIscoSlugs: ["beta", "zeta"],
    },
  );

  writeFileSync(join(first, "jobs", "stale.json"), "{}\n");
  writeData(buildData(sources), first);
  assert.deepEqual(readdirSync(join(first, "jobs")).sort(), filenames);
});
