import type { JobIndexEntry } from "../../lib/types.ts";

const initialsPattern =
  /^(?=[a-z]*[ㄱ-ㅎ])[a-zㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ]+$/;

function normalizeSearchText(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s·‧∙・･]+/g, "");
}

export function objectParticle(name: string): "을" | "를" {
  const last = name.charCodeAt(name.length - 1);
  const hasBatchim =
    last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return hasBatchim ? "을" : "를";
}

export function searchJobs(
  jobs: readonly JobIndexEntry[],
  query: string,
  selectedSlugs: ReadonlySet<string>,
): JobIndexEntry[] {
  const term = normalizeSearchText(query);
  if (!term) return [];

  const searchInitials = initialsPattern.test(term);
  const matches: { job: JobIndexEntry; rank: number }[] = [];

  for (const job of jobs) {
    if (selectedSlugs.has(job.slug)) continue;

    const names = [job.name, ...job.aliases].map(normalizeSearchText);
    const initials = searchInitials ? normalizeSearchText(job.chosung) : "";
    if (names.includes(term)) {
      matches.push({ job, rank: 0 });
    } else if (
      names.some((name) => name.startsWith(term)) ||
      initials.startsWith(term)
    ) {
      matches.push({ job, rank: 1 });
    } else if (
      names.some((name) => name.includes(term)) ||
      initials.includes(term)
    ) {
      matches.push({ job, rank: 2 });
    }
  }

  return matches
    .sort((a, b) => a.rank - b.rank || a.job.popularRank - b.job.popularRank)
    .map(({ job }) => job);
}
