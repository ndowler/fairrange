import { db } from "@/lib/db";
import { integrations } from "@/lib/env";
import { normalizeTitle } from "./normalize";
import { offlineSearch } from "./offline";
import { onetSearch } from "./onet";
import { rerankCandidates } from "./rerank";
import type { SocSearchResult } from "./types";

/** Preselect threshold: below this the user must pick from top 3. */
export const CONFIDENCE_PRESELECT = 0.85;
/** Top-two gap under this → ambiguous/hybrid title → primary-duties question. */
export const AMBIGUITY_GAP = 0.12;

/**
 * Title→SOC resolution pipeline:
 *   learned cache (human-confirmed) → engine (O*NET live | offline index)
 *   → LLM re-rank (language only) → ambiguity flag.
 * A range is NEVER generated without explicit or default-confirmed SOC —
 * the confirm gate lives in the UI; this function only ranks.
 */
export async function searchSoc(
  title: string,
  description?: string,
): Promise<SocSearchResult> {
  const norm = normalizeTitle(title);

  let candidates;
  let engine: string;
  if (integrations.onet) {
    try {
      candidates = await onetSearch(title);
      engine = "onet-live";
    } catch (err) {
      console.warn("[soc] O*NET search failed; falling back to offline index:", err);
      candidates = offlineSearch(title, description);
      engine = "offline-index";
    }
  } else {
    candidates = offlineSearch(title, description);
    engine = "offline-index";
  }

  candidates = await rerankCandidates(title, description, candidates);

  // Learned cache: human-confirmed matches for this exact normalized title
  // outrank everything (speeds repeat lookups).
  const learned = await db.socTitleMap.findUnique({ where: { normalizedTitle: norm } });
  if (learned) {
    const existing = candidates.find((c) => c.soc === learned.socCode);
    const boosted = {
      soc: learned.socCode,
      title: existing?.title ?? learned.socTitle,
      confidence: 0.95,
      why: `Users confirmed this match for "${title.trim()}" ${learned.confirmCount} time${learned.confirmCount === 1 ? "" : "s"}.`,
      fromLearnedCache: true,
    };
    candidates = [boosted, ...candidates.filter((c) => c.soc !== learned.socCode)];
  }

  candidates = candidates.slice(0, 5);
  const ambiguous =
    candidates.length >= 2 &&
    candidates[0].confidence - candidates[1].confidence < AMBIGUITY_GAP &&
    !candidates[0].fromLearnedCache;

  return { candidates, ambiguous, engine };
}

/** Record a human confirmation into the learned cache (confirm gate callback). */
export async function recordConfirmation(title: string, soc: string, socTitle: string) {
  const norm = normalizeTitle(title);
  if (!norm) return;
  const existing = await db.socTitleMap.findUnique({ where: { normalizedTitle: norm } });
  if (!existing) {
    await db.socTitleMap.create({
      data: { normalizedTitle: norm, socCode: soc, socTitle, confirmCount: 1 },
    });
  } else if (existing.socCode === soc) {
    await db.socTitleMap.update({
      where: { normalizedTitle: norm },
      data: { confirmCount: { increment: 1 }, lastConfirmedAt: new Date() },
    });
  } else {
    // A different SOC was chosen for this title — restart the count rather
    // than letting a stale mapping stay authoritative.
    await db.socTitleMap.update({
      where: { normalizedTitle: norm },
      data: { socCode: soc, socTitle, confirmCount: 1, lastConfirmedAt: new Date() },
    });
  }
}
