import type { JobIndexEntry } from "../../lib/types.ts";

const initialsPattern = /^[ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ]+$/;

export function searchJobs(
  jobs: readonly JobIndexEntry[],
  query: string,
  selectedSlugs: ReadonlySet<string>,
): JobIndexEntry[] {
  const term = query.trim().normalize("NFC").toLowerCase();
  if (!term) return [];

  const compactTerm = term.replace(/\s/g, "");
  const searchInitials = initialsPattern.test(compactTerm);
  const matches: { job: JobIndexEntry; rank: number }[] = [];

  for (const job of jobs) {
    if (selectedSlugs.has(job.slug)) continue;

    const names = [job.name, ...job.aliases].map((name) =>
      name.normalize("NFC").toLowerCase(),
    );
    const initials = searchInitials ? job.chosung.replace(/\s/g, "") : "";
    if (names.includes(term)) {
      matches.push({ job, rank: 0 });
    } else if (
      names.some((name) => name.startsWith(term)) ||
      initials.startsWith(compactTerm)
    ) {
      matches.push({ job, rank: 1 });
    } else if (
      names.some((name) => name.includes(term)) ||
      initials.includes(compactTerm)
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
