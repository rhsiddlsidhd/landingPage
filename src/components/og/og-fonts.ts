import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { ImageResponse } from "next/og";

type Fonts = NonNullable<
  ConstructorParameters<typeof ImageResponse>[1]
>["fonts"];

const regular = await readFile(
  join(process.cwd(), "assets/og/og-sans-regular.otf"),
);
const bold = await readFile(join(process.cwd(), "assets/og/og-sans-bold.otf"));

export function loadOgFonts(): Fonts {
  return [
    { name: "OG Sans", data: regular, weight: 400 },
    { name: "OG Sans", data: bold, weight: 700 },
  ];
}
