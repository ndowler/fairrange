/** Normalize a job title for matching + the learned-title cache key. */
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s/&-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenize(s: string): string[] {
  return normalizeTitle(s)
    .split(/[\s/&-]+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

const STOP = new Set(["of", "the", "and", "for", "to", "in", "an", "a"]);
