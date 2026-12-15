import type { QualityTier } from "./quality-tier.ts";

type SceneSnapshot = Readonly<{
  tier: QualityTier;
  mode: "pending" | "3d" | "fallback";
  sceneVisible: boolean;
}>;

const initialSnapshot: SceneSnapshot = {
  tier: 0,
  mode: "pending",
  sceneVisible: true,
};

export function createSceneStore() {
  let snapshot = initialSnapshot;
  const listeners = new Set<() => void>();

  function update(next: SceneSnapshot) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => initialSnapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    start(tier: QualityTier) {
      if (snapshot.mode === "pending") {
        update({ ...snapshot, tier, mode: tier === 0 ? "fallback" : "3d" });
      }
    },
    setSceneVisible(sceneVisible: boolean) {
      if (sceneVisible !== snapshot.sceneVisible) {
        update({ ...snapshot, sceneVisible });
      }
    },
    decline() {
      if (snapshot.mode !== "3d") return;
      if (snapshot.tier === 3) update({ ...snapshot, tier: 2 });
      else if (snapshot.tier === 2) update({ ...snapshot, tier: 1 });
    },
    fallback() {
      if (snapshot.mode !== "fallback") {
        update({ ...snapshot, tier: 0, mode: "fallback" });
      }
    },
    reset() {
      if (snapshot !== initialSnapshot) update(initialSnapshot);
    },
  };
}

export const sceneStore = createSceneStore();
