export function formatResultTitle(names: readonly string[]): string {
  return `${names.join(" vs ")}, AI 영향도는?`;
}
