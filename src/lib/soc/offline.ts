import { OCCUPATIONS } from "@/data/occupations";
import { normalizeTitle, tokenize } from "./normalize";
import type { SocCandidate } from "./types";

/**
 * Offline title→SOC search over the bundled occupation index.
 * Fallback engine when O*NET Web Services keys are absent (demo mode).
 */
export function offlineSearch(title: string, description?: string): SocCandidate[] {
  const norm = normalizeTitle(title);
  const titleTokens = new Set(tokenize(title));
  const descTokens = new Set(tokenize(description ?? ""));

  const scored = OCCUPATIONS.map((occ) => {
    let score = 0;
    let why = "";

    // Exact alternate-title match is the strongest signal.
    const exactAlt = occ.altTitles.find((alt) => normalizeTitle(alt) === norm);
    if (exactAlt) {
      score = 0.95;
      why = `"${title.trim()}" is a standard alternate title for this occupation.`;
    } else {
      // Substring matches need enough signal — short alt titles ("ma", "rn")
      // must match exactly, not as substrings of unrelated titles.
      const partialAlt = occ.altTitles.find((alt) => {
        const a = normalizeTitle(alt);
        if (a.length < 5 || norm.length < 5) return false;
        return norm.includes(a) || a.includes(norm);
      });
      if (partialAlt) {
        score = 0.8;
        why = `Close to the common title "${partialAlt}".`;
      }
    }

    // Token overlap with occupation title + alt titles.
    const occTokens = new Set([
      ...tokenize(occ.title),
      ...occ.altTitles.flatMap((a) => tokenize(a)),
    ]);
    const overlap = [...titleTokens].filter((t) => occTokens.has(t)).length;
    const overlapScore = titleTokens.size > 0 ? overlap / titleTokens.size : 0;
    if (overlapScore * 0.7 > score) {
      score = overlapScore * 0.7;
      why = `Job-title keywords overlap with "${occ.title}".`;
    }

    // Pasted description nudges the score (weak signal).
    if (descTokens.size > 0) {
      const dTokens = new Set(tokenize(occ.description));
      const dOverlap = [...descTokens].filter((t) => dTokens.has(t)).length;
      score = Math.min(0.98, score + Math.min(0.1, dOverlap * 0.02));
    }

    return {
      soc: occ.soc,
      title: occ.title,
      confidence: Math.round(score * 100) / 100,
      why: why || `Partial keyword similarity to "${occ.title}".`,
    };
  });

  return scored
    .filter((c) => c.confidence >= 0.2)
    .sort((a, b) => b.confidence - a.confidence)
    .slice(0, 5);
}
