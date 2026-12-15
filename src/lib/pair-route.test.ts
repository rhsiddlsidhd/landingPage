import assert from "node:assert/strict";
import { test } from "node:test";

import { decidePairRoute } from "./pair-route.ts";

const known = new Set(["doctor", "nurse", "software-developer", "hairdresser"]);

for (const pathname of [
  "/vs",
  "/vs/",
  "/vs/software-developer-vs-unknown",
  "/vs/software-developer",
  "/vs/doctor-vs-hairdresser-vs-nurse-vs-software-developer",
  "/vs/nurse-vs-nurse",
  "/vs/Nurse-vs-doctor",
  "/vs/-vs-nurse",
  "/vs/doctor-vs-",
  "/vs/doctor-vs--vs-nurse",
  "/vs/doctor-vs-nur_se",
  "/vs/doctor-vs-%6Eurse",
  "/vs/doctor-vs-nurse/extra",
  "/vs/doctor-vs-nurse/opengraph-image/card/extra",
  "/vs//opengraph-image",
  "/vs/nurse-vs-unknown/opengraph-image",
  "/vs/nurse-vs-nurse/opengraph-image/card",
]) {
  test(`rejects ${pathname}`, () => {
    assert.deepEqual(decidePairRoute(pathname, known), { kind: "not-found" });
  });
}

for (const pathname of [
  "/vs/doctor-vs-nurse",
  "/vs/doctor-vs-nurse-vs-software-developer",
  "/vs/doctor-vs-nurse/",
  "/vs/doctor-vs-nurse/opengraph-image",
  "/vs/doctor-vs-nurse/opengraph-image/card",
]) {
  test(`passes through ${pathname}`, () => {
    assert.deepEqual(decidePairRoute(pathname, known), { kind: "next" });
  });
}

for (const [pathname, location] of [
  ["/vs/nurse-vs-doctor", "/vs/doctor-vs-nurse"],
  [
    "/vs/software-developer-vs-nurse-vs-doctor",
    "/vs/doctor-vs-nurse-vs-software-developer",
  ],
  ["/vs/nurse-vs-doctor/", "/vs/doctor-vs-nurse"],
  [
    "/vs/nurse-vs-doctor/opengraph-image",
    "/vs/doctor-vs-nurse/opengraph-image",
  ],
  [
    "/vs/nurse-vs-doctor/opengraph-image/card/",
    "/vs/doctor-vs-nurse/opengraph-image/card",
  ],
]) {
  test(`redirects ${pathname} to ${location}`, () => {
    assert.deepEqual(decidePairRoute(pathname, known), {
      kind: "redirect",
      location,
    });
  });
}
