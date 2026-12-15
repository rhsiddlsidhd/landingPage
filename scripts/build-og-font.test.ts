import { execFileSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

test("OG font subsets cover current job names, labels, and image copy", () => {
  const script = fileURLToPath(new URL("build-og-font.ts", import.meta.url));
  execFileSync(process.execPath, [script, "--check"], { stdio: "inherit" });
});
