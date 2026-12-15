import { CompareSection } from "@/sections/compare-section";
import { ConceptSection } from "@/sections/concept-section";
import { HeroSection } from "@/sections/hero-section";
import { ShiftSection } from "@/sections/shift-section";
import { SourcesSection } from "@/sections/sources-section";
import { ThreatSection } from "@/sections/threat-section";
import { SceneGate } from "@/three/scene-gate-lazy";

export default function Home() {
  return (
    <main>
      <div id="scene-sections" className="isolate">
        <SceneGate />
        <HeroSection />
        <ThreatSection />
        <ShiftSection />
        <ConceptSection />
      </div>
      <div className="relative">
        <CompareSection />
        <SourcesSection />
      </div>
    </main>
  );
}
