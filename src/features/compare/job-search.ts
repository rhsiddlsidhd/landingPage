import type { JobIndexEntry } from "../../lib/types.ts";

const initialsPattern =
  /^(?=[a-z]*[ㄱ-ㅎ])[a-zㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ]+$/;

function normalizeSearchText(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s·‧∙・･]+/g, "");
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
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        (a.job.popularRank ?? Infinity) - (b.job.popularRank ?? Infinity),
    )
    .map(({ job }) => job);
}
