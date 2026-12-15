import assert from "node:assert/strict";
import { test } from "node:test";
import { createSceneStore } from "./scene-store.ts";

test("starts pending, opens the gate, and declines one tier at a time to 1", () => {
  const store = createSceneStore();
  const initial = store.getSnapshot();
  assert.deepEqual(initial, { tier: 0, mode: "pending", sceneVisible: true });
  assert.equal(initial, store.getServerSnapshot());

  store.start(3);
  assert.deepEqual(store.getSnapshot(), {
    tier: 3,
    mode: "3d",
    sceneVisible: true,
  });
  store.decline();
  assert.equal(store.getSnapshot().tier, 2);
  store.decline();
  store.decline();
  assert.deepEqual(store.getSnapshot(), {
    tier: 1,
    mode: "3d",
    sceneVisible: true,
  });

  store.fallback();
  store.start(3);
  store.decline();
  assert.deepEqual(store.getSnapshot(), {
    tier: 0,
    mode: "fallback",
    sceneVisible: true,
  });
  assert.equal(store.getServerSnapshot(), initial);
});

test("tier 0 enters fallback and visibility only notifies on a change", () => {
  const store = createSceneStore();
  let notifications = 0;
  const unsubscribe = store.subscribe(() => notifications++);

  store.setSceneVisible(false);
  const hidden = store.getSnapshot();
  store.setSceneVisible(false);
  assert.equal(store.getSnapshot(), hidden);
  store.start(0);
  store.fallback();
  assert.deepEqual(store.getSnapshot(), {
    tier: 0,
    mode: "fallback",
    sceneVisible: false,
  });
  store.setSceneVisible(true);
  assert.equal(notifications, 3);

  unsubscribe();
  store.reset();
  assert.equal(store.getSnapshot(), store.getServerSnapshot());
  assert.equal(notifications, 3);
});
