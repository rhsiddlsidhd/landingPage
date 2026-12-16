import assert from "node:assert/strict";
import { test } from "node:test";

import { decideResultRoute } from "./pair-route.ts";

const known = new Set(["doctor", "nurse", "software-developer", "hairdresser"]);

function decide(path: string) {
  return decideResultRoute(new URL(path, "https://example.com"), known);
}

for (const path of [
  "/jobs",
  "/jobs?other=doctor",
  "/jobs?j=",
  "/jobs?j=,",
  "/jobs?j=nurse,",
  "/jobs?j=doctor,,nurse",
  "/jobs?j=doctor,hairdresser,nurse,software-developer",
  "/jobs?j=nurse,nurse",
  "/jobs?j=nurse,%20nurse",
  "/jobs?j=unknown",
  "/jobs?j=unknown&j=nurse",
  "/jobs?j=nurse,unknown",
  "/jobs?j=Nurse",
  "/jobs?j=doc+tor",
  "/jobs?j=doctor-vs-nurse",
  "/vs",
  "/vs/",
  "/vs/software-developer-vs-unknown",
  "/vs/doctor-vs-hairdresser-vs-nurse-vs-software-developer",
  "/vs/nurse-vs-nurse",
  "/vs/Nurse-vs-doctor",
  "/vs/-vs-nurse",
  "/vs/doctor-vs-",
  "/vs/doctor-vs--vs-nurse",
  "/vs/doctor-vs-nur_se",
  "/vs/doctor-vs-%6Eurse",
  "/vs/doctor-vs-nurse/extra",
  "/vs/doctor-vs-nurse/opengraph-image/card",
  "/vs//opengraph-image",
  "/vs/nurse-vs-unknown/opengraph-image",
  "/vs/nurse-vs-nurse/opengraph-image",
  "/results",
  "/results/unknown",
  "/results/doctor,nurse",
  "/results/nurse-vs-doctor",
  "/results/doctor-vs-doctor",
  "/results/doctor-vs-hairdresser-vs-nurse-vs-software-developer",
  "/results/nurse-vs-doctor/opengraph-image",
  "/results/unknown/opengraph-image",
  "/results/nurse/opengraph-image/card",
  "/results/nurse/extra",
]) {
  test(`rejects ${path}`, () => {
    assert.deepEqual(decide(path), { kind: "not-found" });
  });
}

for (const [path, location] of [
  ["/jobs?j=nurse", "/results/nurse"],
  ["/jobs?j=doctor,nurse", "/results/doctor-vs-nurse"],
  ["/jobs?j=doctor,nurse&fbclid=x", "/results/doctor-vs-nurse"],
  ["/jobs?j=doctor%2Cnurse", "/results/doctor-vs-nurse"],
  [
    "/jobs?j=doctor,nurse,software-developer",
    "/results/doctor-vs-nurse-vs-software-developer",
  ],
]) {
  test(`rewrites ${path} to a canonical result`, () => {
    assert.deepEqual(decide(path), { kind: "rewrite", location });
    assert.deepEqual(decide(location), { kind: "next" });
  });
}

for (const path of [
  "/results/nurse/opengraph-image",
  "/results/doctor-vs-nurse/opengraph-image",
  "/results/doctor-vs-nurse-vs-software-developer/opengraph-image",
]) {
  test(`passes through ${path}`, () => {
    assert.deepEqual(decide(path), { kind: "next" });
  });
}

for (const [path, location] of [
  ["/jobs?j=nurse,doctor", "/jobs?j=doctor,nurse"],
  [
    "/jobs?j=software-developer,nurse,doctor",
    "/jobs?j=doctor,nurse,software-developer",
  ],
  ["/jobs?j=doctor,%20nurse", "/jobs?j=doctor,nurse"],
  ["/jobs?j=+nurse+", "/jobs?j=nurse"],
  ["/jobs?j=nurse,doctor&utm_source=k", "/jobs?j=doctor,nurse&utm_source=k"],
  ["/jobs?j=nurse&j=doctor", "/jobs?j=nurse"],
  [
    "/jobs?ref=first&j=nurse&utm_source=k&j=doctor&ref=last",
    "/jobs?j=nurse&ref=first&utm_source=k&ref=last",
  ],
  ["/vs/nurse", "/jobs?j=nurse"],
  ["/vs/doctor-vs-nurse", "/jobs?j=doctor,nurse"],
  ["/vs/nurse-vs-doctor?ref=test", "/jobs?j=doctor,nurse"],
  [
    "/vs/software-developer-vs-nurse-vs-doctor",
    "/jobs?j=doctor,nurse,software-developer",
  ],
  ["/vs/nurse-vs-doctor/", "/jobs?j=doctor,nurse"],
  ["/vs/nurse/opengraph-image", "/results/nurse/opengraph-image"],
  [
    "/vs/doctor-vs-nurse/opengraph-image",
    "/results/doctor-vs-nurse/opengraph-image",
  ],
  [
    "/vs/nurse-vs-doctor/opengraph-image",
    "/results/doctor-vs-nurse/opengraph-image",
  ],
]) {
  test(`redirects ${path} to ${location}`, () => {
    assert.deepEqual(decide(path), { kind: "redirect", location });
  });
}
