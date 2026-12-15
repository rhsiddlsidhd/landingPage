import { CompareSection } from "@/sections/compare-section";
import { ConceptSection } from "@/sections/concept-section";
import { HeroSection } from "@/sections/hero-section";
import { ShiftSection } from "@/sections/shift-section";
import { SourcesSection } from "@/sections/sources-section";
import { ThreatSection } from "@/sections/threat-section";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <ThreatSection />
      <ShiftSection />
      <ConceptSection />
      <CompareSection />
      <SourcesSection />
    </main>
  );
}
