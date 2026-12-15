import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { buildData } from "./build-data.ts";
import { checkData } from "./check-data.ts";
import { readDataSources } from "./data-lib.ts";

const sourcesUrl = new URL("./fixtures/data/", import.meta.url);

function fixture() {
  const sources = readDataSources(sourcesUrl);
  const generated = buildData(sources);
  return {
    ...sources,
    index: generated.index.map((job) => ({ ...job, slug: String(job.slug) })),
    details: new Map(
      [...generated.details].map(([filename, detail]) => [
        filename,
        structuredClone(detail),
      ]),
    ),
    publishedSlugs: ["alpha", "beta", "zeta"],
  };
}
test("checkData accepts valid inputs and generated data", () => {
  assert.deepEqual(checkData(fixture()), []);
});

function violation(
  title: string,
  mutate: (input: ReturnType<typeof fixture>) => void,
  expected: string | RegExp,
) {
  test(`checkData rejects ${title}`, () => {
    const input = fixture();
    mutate(input);
    const errors = checkData(input);
    assert.equal(errors.length, 1, errors.join("\n"));
    if (typeof expected === "string") assert.deepEqual(errors, [expected]);
    else assert.match(errors[0], expected);
  });
}

violation(
  "an invalid slug",
  (input) => {
    input.jobs[0].slug = "Zeta";
    input.publishedSlugs = ["Zeta", "alpha", "beta"];
  },
  /invalid slug "Zeta"/,
);

violation(
  "a reserved vs token",
  (input) => {
    input.jobs[0].slug = "zeta-vs-test";
    input.publishedSlugs[2] = "zeta-vs-test";
  },
  /reserved "vs" token/,
);

violation(
  "a duplicate slug",
  (input) => {
    input.jobs.push({
      ...input.jobs[0],
      name: "시스템 개발자",
      aliases: [],
      popularRank: "4",
    });
  },
  /duplicate slug "zeta"/,
);

violation(
  "a duplicate name",
  (input) => {
    input.jobs[1].name = input.jobs[0].name;
  },
  /duplicate name/,
);

violation(
  "an alias matching another job's name",
  (input) => {
    input.jobs[1].aliases.push(input.jobs[0].name.normalize("NFD"));
  },
  /alias collision/,
);

violation(
  "an alias matching another job's alias",
  (input) => {
    input.jobs[1].aliases.push(input.jobs[0].aliases[0]);
  },
  /alias collision/,
);

violation(
  "an ISCO code with fewer than four digits",
  (input) => {
    input.jobs.push({
      ...input.jobs[0],
      slug: "invalid",
      name: "검사 직업",
      aliases: [],
      isco08: "123",
      popularRank: "4",
    });
  },
  /must have 4 digits/,
);

violation(
  "a mapped ISCO code without raw tasks",
  (input) => {
    input.jobs.push({
      ...input.jobs[0],
      slug: "missing",
      name: "검사 직업",
      aliases: [],
      isco08: "9999",
      popularRank: "4",
    });
  },
  /no raw tasks for ISCO 9999/,
);

violation(
  "a missing detail",
  (input) => {
    input.details.delete("alpha.json");
  },
  /Missing detail jobs\/alpha\.json/,
);

violation(
  "an extra detail file",
  (input) => {
    input.details.set("stale.json", input.details.get("alpha.json")!);
  },
  /Unexpected detail file jobs\/stale\.json/,
);

for (const [field, value] of [
  ["slug", "different"],
  ["name", "다른 이름"],
  ["isco08", "2643"],
] as const) {
  violation(
    `a detail with mismatched ${field}`,
    (input) => {
      Object.assign(input.details.get("alpha.json")!, { [field]: value });
    },
    new RegExp(`^jobs/alpha\\.json\\.${field}: expected .* found .*$`),
  );
}

violation(
  "a missing translation",
  (input) => {
    input.translations.shift();
  },
  /missing translation for 2512-1/,
);

violation(
  "a blank translation",
  (input) => {
    input.translations[0].label = " \t";
  },
  /empty task_ko for 2512-1/,
);

violation(
  "a translation for an unmapped task",
  (input) => {
    input.translations.push({
      id: "2643-1",
      isco08: "2643",
      text: "Translate documents",
      label: "문서를 번역한다",
    });
  },
  /no mapped raw task for ISCO 2643/,
);

violation(
  "a translation with the wrong ISCO",
  (input) => {
    input.translations[0].isco08 = "2643";
  },
  /2512-1 has no mapped raw task for ISCO 2643/,
);

violation(
  "a translation whose English differs from the source",
  (input) => {
    input.translations[0].text += " ";
  },
  /task_en differs from raw Task_ISCO for 2512-1/,
);

violation(
  "a duplicate translation",
  (input) => {
    input.translations.push(input.translations[0]);
  },
  /duplicate translation for 2512-1/,
);

violation(
  "a published slug no longer in jobs.csv",
  (input) => {
    input.publishedSlugs.splice(2, 0, "old-job");
  },
  /published slug "old-job" is missing from jobs\.csv/,
);

violation(
  "an unsorted published slug list",
  (input) => {
    input.publishedSlugs.reverse().splice(2, 1);
  },
  /slugs must be sorted and unique/,
);

violation(
  "a non-finite detail impact",
  (input) => {
    input.details.get("alpha.json")!.tasks[0].impact = Infinity;
  },
  /task 1 impact must be a number in \[0, 1\]/,
);

violation(
  "an out-of-range detail summaryImpact",
  (input) => {
    input.details.get("alpha.json")!.summaryImpact = 1.01;
  },
  /summaryImpact must be a number in \[0, 1\]/,
);

violation(
  "an out-of-range source impact",
  (input) => {
    input.rawTasks[0].impact = -0.01;
  },
  /Raw CSV: impact .* must be a number in \[0, 1\]/,
);

violation(
  "a non-finite source summaryImpact",
  (input) => {
    input.rawTasks[0].summaryImpact = NaN;
  },
  /Raw CSV: summaryImpact .* must be a number in \[0, 1\]/,
);

for (const [slug, error] of [
  ["Alpha", 'jobs-index.json: invalid slug "Alpha"'],
  [
    "alpha-vs-beta",
    'jobs-index.json: slug "alpha-vs-beta" contains the reserved "vs" token',
  ],
  ["beta", 'jobs-index.json: duplicate slug "beta"'],
] as const) {
  violation(
    `index slug ${slug}`,
    (input) => {
      input.index[0].slug = slug;
    },
    error,
  );
}

for (const [isco08, error] of [
  ["123", 'jobs-index.json: ISCO "123" for alpha must have 4 digits'],
  ["9999", "jobs-index.json: no raw tasks for ISCO 9999 (alpha)"],
] as const) {
  violation(
    `index ISCO ${isco08}`,
    (input) => {
      input.index[0].isco08 = isco08;
    },
    error,
  );
}

violation(
  "a non-object index entry",
  (input) => {
    Object.assign(input.index, { 0: null });
  },
  "jobs-index.json: invalid entry 1",
);

violation(
  "a malformed index field",
  (input) => {
    Object.assign(input.index[0], { aliases: "코더" });
  },
  "jobs-index.json: invalid entry 1 (alpha): invalid aliases",
);

for (const [field, value, error] of [
  ["name", "다른 개발자", "name: expected '개발자', found '다른 개발자'"],
  [
    "aliases",
    ["다른 별칭", "코더"],
    "aliases[0]: expected '프로그래머', found '다른 별칭'",
  ],
  ["chosung", "ㄷㄹ", "chosung: expected 'ㄱㅂㅈ', found 'ㄷㄹ'"],
  ["field", "IT", "field: expected '개발', found 'IT'"],
  ["isco08", "2643", "isco08: expected '2512', found '2643'"],
  ["popularRank", 4, "popularRank: expected 1, found 4"],
] as const) {
  violation(
    `index ${field} drift`,
    (input) => {
      Object.assign(input.index[0], { [field]: value });
    },
    `jobs-index.json (alpha).${error}`,
  );
}

violation(
  "an out-of-order index",
  (input) => {
    [input.index[0], input.index[1]] = [input.index[1], input.index[0]];
  },
  'jobs-index.json: wrong slug order at entry 1 (expected "alpha", found "beta")',
);

violation(
  "an unexpected generated slug",
  (input) => {
    input.index.push({
      ...input.index[0],
      slug: "extra",
      name: "추가 직업",
      aliases: ["추가 별칭"],
    });
  },
  'jobs-index.json: unexpected slug "extra" absent from jobs.csv',
);

for (const [published, error] of [
  [
    true,
    'published-slugs.txt: published slug "alpha" is missing from jobs-index.json',
  ],
  [false, 'jobs-index.json: missing slug "alpha" from jobs.csv'],
] as const) {
  violation(
    `an omitted ${published ? "published" : "unpublished"} job and its detail`,
    (input) => {
      input.index.shift();
      input.details.delete("alpha.json");
      if (!published) input.publishedSlugs.shift();
    },
    error,
  );
}

violation(
  "an in-range but incorrect summaryImpact",
  (input) => {
    input.details.get("alpha.json")!.summaryImpact = 0.5;
  },
  "jobs/alpha.json.summaryImpact: expected 0.61, found 0.5",
);

violation(
  "an in-range but incorrect task impact",
  (input) => {
    input.details.get("alpha.json")!.tasks[0].impact = 0.8;
  },
  "jobs/alpha.json.tasks[0].impact: expected 0.9, found 0.8",
);

violation(
  "a changed task label",
  (input) => {
    input.details.get("alpha.json")!.tasks[0].label = "변경한다";
  },
  "jobs/alpha.json.tasks[0].label: expected '소프트웨어를 설계한다', found '변경한다'",
);

violation(
  "a missing task",
  (input) => {
    input.details.get("alpha.json")!.tasks.pop();
  },
  "jobs/alpha.json.tasks.length: expected 4, found 3",
);

test("checkData rejects reordered tasks with tied impacts", () => {
  const input = fixture();
  const tasks = input.details.get("alpha.json")!.tasks;
  [tasks[1], tasks[2]] = [tasks[2], tasks[1]];
  assert.deepEqual(checkData(input), [
    "jobs/alpha.json.tasks[1].label: expected '테스트 코드와 기능 코드를 작성한다', found '코드를 검토한다'",
    "jobs/alpha.json.tasks[2].label: expected '코드를 검토한다', found '테스트 코드와 기능 코드를 작성한다'",
  ]);
});

violation(
  "unsorted sameIscoSlugs",
  (input) => {
    input.details.get("alpha.json")!.sameIscoSlugs.reverse();
  },
  'jobs/alpha.json: sameIscoSlugs must list the sorted other slugs with ISCO 2512 (expected ["beta","zeta"], found ["zeta","beta"])',
);

violation(
  "an empty generated task label",
  (input) => {
    input.details.get("alpha.json")!.tasks[0].label = "";
  },
  "jobs/alpha.json: task 1 label must not be empty",
);

for (const rank of [
  "",
  "0",
  "-1",
  "01",
  "1.0",
  "2e0",
  "+2",
  " 2",
  "2\n",
  "9007199254740993",
]) {
  violation(
    `popular_rank ${JSON.stringify(rank)}`,
    (input) => {
      input.jobs[0].popularRank = rank;
    },
    `jobs.csv: popular_rank for zeta must be a positive safe integer written in plain digits (${JSON.stringify(rank)})`,
  );
}

violation(
  "a duplicate popular_rank",
  (input) => {
    input.jobs[0].popularRank = "2";
  },
  "jobs.csv: duplicate popular_rank 2 for zeta and beta",
);

violation(
  "inconsistent mean_score_2025 for an unmapped ISCO",
  (input) => {
    input.rawTasks.push({
      ...input.rawTasks.at(-1)!,
      taskId: "2",
      summaryImpact: 0.5,
    });
  },
  "Raw CSV: mean_score_2025 for 2643-2 differs from ISCO 2643 mean (expected 0.4, found 0.5)",
);

for (const field of ["slug", "name", "isco08", "field", "aliases"] as const) {
  for (const value of ["", " untrimmed "]) {
    violation(
      `${field} ${JSON.stringify(value)}`,
      (input) => {
        if (field === "aliases") input.jobs[0].aliases = [value];
        else input.jobs[0][field] = value;
      },
      `jobs.csv: ${field === "aliases" ? `alias ${JSON.stringify(value)} for zeta` : field === "slug" ? `slug ${JSON.stringify(value)}` : `${field} for zeta`} must be non-empty and trimmed`,
    );
  }
}

violation(
  "a raw taskID containing a non-digit",
  (input) => {
    input.rawTasks[0].taskId = "10a";
  },
  'Raw CSV: taskID "10a" for ISCO 2512 must contain only digits',
);

test("check-data CLI exits 0 for a valid fixture and 1 for an empty alias in the source CSV", async (t) => {
  const temp = mkdtempSync(join(tmpdir(), "landing-page-check-data-"));
  t.after(() => rmSync(temp, { recursive: true }));
  const root = fileURLToPath(new URL("../", import.meta.url));
  const sources = fileURLToPath(sourcesUrl);
  const data = join(temp, "generated");
  const run = (...args: string[]) =>
    spawnSync(process.execPath, args, { cwd: root, encoding: "utf8" });
  const build = run(
    "scripts/build-data.ts",
    "--sources",
    sources,
    "--out",
    data,
  );
  assert.equal(build.status, 0, build.stderr);

  await t.test("valid file-level fixture", () => {
    const check = run(
      "scripts/check-data.ts",
      "--sources",
      sources,
      "--data",
      data,
    );
    assert.equal(check.status, 0, check.stderr);
    assert.equal(
      check.stdout.trim(),
      "Data checks passed (3 jobs, 4 translations).",
    );
  });

  await t.test("invalid file-level fixture", () => {
    const invalid = join(temp, "invalid sources");
    cpSync(sources, invalid, { recursive: true });
    const csv = join(invalid, "mapping", "jobs.csv");
    writeFileSync(
      csv,
      readFileSync(csv, "utf8").replace("서버 개발자", "a||b"),
    );
    const check = run(
      "scripts/check-data.ts",
      "--sources",
      invalid,
      "--data",
      data,
    );
    assert.equal(check.status, 1, check.stderr);
    assert.equal(
      check.stderr.trim(),
      'jobs.csv: alias "" for zeta must be non-empty and trimmed',
    );
  });
});
