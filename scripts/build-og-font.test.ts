import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  checksum,
  collectImageCopy,
  readFontTables,
  readNameRecords,
  readNameText,
} from "./build-og-font.ts";

test("OG copy collection includes JSX, strings and all template segments", () => {
  const sample = [
    'const label = "문자열";',
    "const note = `치환 없음`;",
    'const image = <div title="속성">본문{`처음 ${label} 중간 ${note} 끝`}</div>;',
  ].join("\n");

  assert.equal(
    collectImageCopy(sample),
    "문자열 치환 없음 속성 본문 처음 중간 끝",
  );
});

for (const weight of ["Regular", "Bold"]) {
  test(`OG Sans ${weight} has renamed sfnt records and valid checksums`, () => {
    const font = readFileSync(
      new URL(
        `../assets/og/og-sans-${weight.toLowerCase()}.otf`,
        import.meta.url,
      ),
    );
    const names = readNameRecords(font);
    for (const record of names)
      assert.doesNotMatch(readNameText(record), /Pretendard/i);

    const identities = names.filter(({ id }) => id === 1 || id === 16);
    assert.ok(identities.length > 0);
    for (const { platform, encoding, language } of identities) {
      const localized = new Map(
        names
          .filter(
            (record) =>
              record.platform === platform &&
              record.encoding === encoding &&
              record.language === language,
          )
          .map((record) => [record.id, readNameText(record)]),
      );
      assert.equal(localized.get(1), "OG Sans");
      assert.equal(localized.get(3), `1.309;OGSans-${weight}`);
      assert.equal(localized.get(4), `OG Sans ${weight}`);
      assert.equal(localized.get(6), `OGSans-${weight}`);
      assert.equal(localized.get(16), "OG Sans");
      assert.equal(localized.get(17), weight);
    }
    assert.ok(
      names.some(
        (record) => record.id === 0 && /Copyright/.test(readNameText(record)),
      ),
    );
    assert.ok(
      names.some(
        (record) =>
          record.id === 13 &&
          /SIL Open Font License/.test(readNameText(record)),
      ),
    );
    assert.ok(
      names.some(
        (record) => record.id === 14 && /OFL/.test(readNameText(record)),
      ),
    );

    const tables = readFontTables(font);
    assert.ok(tables.has("head") && tables.has("name"));
    for (const [tag, { data, checksum: expected }] of tables) {
      const bytes = Buffer.from(data);
      if (tag === "head") bytes.writeUInt32BE(0, 8);
      assert.equal(checksum(bytes), expected, `${tag} checksum`);
    }
    assert.equal(checksum(font), 0xb1b0afba, "whole font checksum");
  });
}

test("OG font subsets cover current job names, labels, and image copy", () => {
  const script = fileURLToPath(new URL("build-og-font.ts", import.meta.url));
  execFileSync(process.execPath, [script, "--check"], { stdio: "inherit" });
});
