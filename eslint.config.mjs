import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const restrictedPackages = ["three", "gsap", "@gsap/react"];

const motionPath = "^(?:@/|\\./|(?:\\.\\./)+)motion";
const firstViewModules = [
  "scene-store",
  "quality-tier",
  "tier-config",
  "particles-manifest",
];

const barrelRestrictions = [
  {
    regex: "^(\\.{1,2}/|@/)(.*/)?three(/index)?$",
    message: "Use direct 3D imports, not barrels (ADR-0005).",
  },
  {
    regex: `${motionPath}(?:/index)?$`,
    message: "Use direct motion imports, not barrels (ADR-0005).",
  },
  {
    // group patterns use gitignore rules and would also block direct
    // imports under the folder, so match only the folder itself.
    regex: "^(\\.{1,2}/|@/)(.*/)?features/compare(/index)?/?$",
    message: "Compare has no barrel import (ADR-0022).",
  },
];

const packageRestrictions = (message, extraPatterns = []) => ({
  paths: restrictedPackages.map((name) => ({ name, message })),
  patterns: [
    {
      group: ["three/*", "gsap/*", "@gsap/react/*", "@react-three/*"],
      message,
    },
    ...extraPatterns,
    ...barrelRestrictions,
  ],
});

const firstViewImport = `(?:${firstViewModules.join("|")})(?:\\.ts)?$`;
const sceneEntryImport = "scene-(?:gate|fallback)-lazy(?:\\.tsx)?$";
const lazyOnlyPatterns = (allowed = firstViewImport) => [
  {
    regex: `^(?:\\.{1,2}/|@/)(?:.*/)?three/(?!${allowed})|${motionPath}(?:/|$)`,
    message: "Eager modules must avoid lazy code (ADR-0021).",
  },
];

const eagerPackageMessage =
  "Eager modules must avoid 3D and animation libraries (ADR-0018).";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  prettier,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: barrelRestrictions }],
    },
  },
  {
    files: [`src/three/{${firstViewModules.join(",")}}.ts`],
    rules: {
      "no-restricted-imports": [
        "error",
        packageRestrictions(
          "First-view modules must avoid 3D and animation libraries (ADR-0018).",
          [
            ...lazyOnlyPatterns(),
            {
              regex: `^\\./(?!${firstViewImport})`,
              message: "First-view modules must avoid lazy code (ADR-0021).",
            },
          ],
        ),
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/three/**", "src/motion/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        packageRestrictions(
          eagerPackageMessage,
          lazyOnlyPatterns(`${firstViewImport}|${sceneEntryImport}`),
        ),
      ],
    },
  },
  {
    files: ["src/{three,motion}/**/*-lazy.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        packageRestrictions(eagerPackageMessage, [
          {
            regex: `^\\.{1,2}/(?!(?:.*/)?(?:${firstViewImport}|[^/]+-lazy(?:\\.tsx)?$))`,
            message:
              "Eager entries must dynamically import lazy code (ADR-0021).",
          },
        ]),
      ],
    },
  },
]);

export default eslintConfig;
