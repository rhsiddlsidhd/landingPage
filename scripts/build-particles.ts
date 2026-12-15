import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const root = new URL("../", import.meta.url);
const particlesDir = new URL("public/particles/", root);
const fallbackDir = new URL("public/fallback/", root);
const requirePackage = createRequire(import.meta.url);
const icons = [
  "code-xml",
  "graduation-cap",
  "heart-pulse",
  "scissors",
  "briefcase-business",
  "puzzle",
] as const;
const pointCount = 3400;
const maskSize = 256;

export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

export function normalizePoint(
  x: number,
  y: number,
  width: number,
  height: number,
) {
  return [(2 * x) / width - 1, 1 - (2 * y) / height] as const;
}

export function sampleStroke(
  mask: Uint8Array,
  width: number,
  height: number,
  count: number,
  seed: number,
) {
  const strokePixels: number[] = [];
  for (let pixel = 0; pixel < mask.length; pixel++) {
    if (mask[pixel] >= 128) strokePixels.push(pixel);
  }
  if (strokePixels.length === 0)
    throw new Error("The icon stroke mask is empty.");

  const random = seededRandom(seed);
  const points = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const pixel = strokePixels[Math.floor(random() * strokePixels.length)];
    const [x, y] = normalizePoint(
      (pixel % width) + random(),
      Math.floor(pixel / width) + random(),
      width,
      height,
    );
    points[i * 2] = x;
    points[i * 2 + 1] = y;
  }
  return points;
}

export function encodePoints(points: Float32Array) {
  const buffer = Buffer.alloc(points.byteLength);
  points.forEach((value, i) => buffer.writeFloatLE(value, i * 4));
  return buffer;
}

type IconData = { node: [string, Record<string, string | number>][] };

async function iconSvg(icon: (typeof icons)[number]) {
  const { __iconData }: { __iconData: IconData } = await import(
    `lucide-react/icons/${icon}`
  );
  const nodes = __iconData.node.map(([tag, attributes]) => {
    const props = Object.entries(attributes)
      .filter(([name]) => name !== "key")
      .map(([name, value]) => `${name}="${value}"`)
      .join(" ");
    return `<${tag} ${props}/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"
    fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    ${nodes.join("")}
  </svg>`;
}

function pointCircles(points: Float32Array) {
  const circles: string[] = [];
  for (let i = 0; i < points.length; i += 2) {
    const x = (50 + 43 * points[i]).toFixed(3);
    const y = (50 - 43 * points[i + 1]).toFixed(3);
    circles.push(`<circle cx="${x}" cy="${y}" r="0.22"/>`);
  }
  return circles.join("");
}

const taskBlocks = `
  <path d="M38 50h12l12-25m-12 25h12m-12 0 12 25" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".45"/>
  <rect x="11" y="33" width="27" height="34"/>
  <rect x="62" y="18" width="27" height="14"/>
  <rect x="62" y="43" width="27" height="14"/>
  <rect x="62" y="68" width="27" height="14"/>`;

function fallbackSvg(
  size: number,
  background: string,
  foreground: string,
  drawing: string,
) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
    <rect width="100" height="100" fill="${background}"/>
    <g fill="${foreground}" color="${foreground}">${drawing}</g>
  </svg>`;
}

async function build() {
  const { default: sharp } = await import("sharp");
  const css = await readFile(new URL("src/app/globals.css", root), "utf8");
  function color(token: string) {
    const value = css.match(
      new RegExp(`--color-${token}: (#[\\da-fA-F]{6});`),
    )?.[1];
    if (!value) throw new Error(`Missing color token: ${token}`);
    return value;
  }

  await Promise.all([
    mkdir(particlesDir, { recursive: true }),
    mkdir(fallbackDir, { recursive: true }),
  ]);

  const clouds = await Promise.all(
    icons.map(async (icon) => {
      const svg = await iconSvg(icon);
      const mask = await sharp(Buffer.from(svg), {
        density: (72 * maskSize) / 24,
      })
        .ensureAlpha()
        .extractChannel("alpha")
        .raw()
        .toBuffer();
      const seed = createHash("sha256").update(icon).digest().readUInt32LE(0);
      const points = sampleStroke(mask, maskSize, maskSize, pointCount, seed);
      await writeFile(
        new URL(`${icon}.bin`, particlesDir),
        encodePoints(points),
      );
      return [icon, points] as const;
    }),
  );
  const cloudByIcon = new Map(clouds);
  const fallbacks = [
    [
      "hero",
      color("ink"),
      color("lime"),
      pointCircles(cloudByIcon.get("code-xml")!),
    ],
    [
      "shift",
      color("paper"),
      color("lime-deep"),
      pointCircles(cloudByIcon.get("puzzle")!),
    ],
    ["concept", color("paper"), color("lime-deep"), taskBlocks],
  ];
  for (const [name, background, foreground, drawing] of fallbacks) {
    for (const size of [720, 1440]) {
      const svg = fallbackSvg(size, background, foreground, drawing);
      const file = `${name}-${size}.webp`;
      const image = sharp(Buffer.from(svg));
      // Soften subpixel detail in the denser cloud before WebP compression.
      if (size === 1440 && name !== "concept") image.blur(2);
      let quality = size === 1440 && name !== "concept" ? 30 : 70;
      let webp = await image.webp({ quality, effort: 6 }).toBuffer();
      while (webp.length > 30_000 && quality > 10) {
        quality -= 10;
        webp = await image.webp({ quality, effort: 6 }).toBuffer();
      }
      if (webp.length > 30_000)
        throw new Error(`${file} exceeds 30 KB (${webp.length} bytes).`);
      await writeFile(new URL(file, fallbackDir), webp);
    }
  }

  const manifest = `// Generated by npm run particles:build.
export const particleManifest = {
  pointCount: ${pointCount},
  icons: [
${icons.map((name) => `    { name: "${name}", path: "/particles/${name}.bin" },`).join("\n")}
  ],
} as const;
`;
  await writeFile(new URL("src/three/particles-manifest.ts", root), manifest);

  const lucidePackage = pathToFileURL(
    requirePackage.resolve("lucide-react/package.json"),
  );
  const license = await readFile(new URL("LICENSE", lucidePackage), "utf8");
  const isc = license.replaceAll("\r\n", "\n").split("\n---")[0].trimEnd();
  await writeFile(new URL("LICENSE-lucide.txt", particlesDir), `${isc}\n`);
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  await build();
}
