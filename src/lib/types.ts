export type Slug = string & { readonly __brand: "Slug" };
export type CanonicalSelection = string & {
  readonly __brand: "CanonicalSelection";
};

export interface JobIndexEntry {
  slug: Slug;
  name: string;
  aliases: string[];
  chosung: string;
  field: string;
  isco08: string;
  popularRank: number;
}

interface TaskBlock {
  label: string;
  impact: number; // ADR-0020: score_2025 (0~1)
}

export interface JobDetail {
  slug: Slug;
  name: string;
  isco08: string;
  summaryImpact: number; // ADR-0020: mean_score_2025
  tasks: TaskBlock[];
  sameIscoSlugs: Slug[];
}

export type SelectionParseResult =
  | {
      ok: true;
      slugs: Slug[];
      canonical: CanonicalSelection;
      isCanonical: boolean;
    }
  | { ok: false; reason: "count" | "unknown-slug" | "duplicate" | "malformed" };
