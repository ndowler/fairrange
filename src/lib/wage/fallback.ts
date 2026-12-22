import { isCompleteCell } from "./percentiles";
import type { FallbackResult, WageCellLike } from "./types";

/**
 * Documented fallback chain: MSA → state → national.
 * The chosen level and the reason are labeled on the report — a suppressed
 * cell never silently produces a fabricated number (accuracy over
 * coverage).
 */
export function resolveFallback<C extends WageCellLike>(candidates: {
  msa?: C | null;
  state?: C | null;
  national?: C | null;
  /** Location had no metro match at all (rural / unlisted city). */
  noMetroForLocation?: boolean;
  metroLabel?: string;
  stateLabel?: string;
}): FallbackResult<C> | null {
  const { msa, state, national } = candidates;

  if (msa && isCompleteCell(msa)) {
    return {
      cell: msa,
      areaType: "msa",
      reason: `Metro-level data used: ${msa.areaLabel}.`,
    };
  }

  if (state && isCompleteCell(state)) {
    let reason: string;
    if (candidates.noMetroForLocation) {
      reason = `No metro-area series exists for this location; state-level data used (${state.areaLabel}).`;
    } else if (msa?.suppressed) {
      reason =
        `BLS suppresses the metro-level cell for this occupation in ${candidates.metroLabel ?? "this metro"} ` +
        `(insufficient sample); state-level data used (${state.areaLabel}).`;
    } else {
      reason = `Metro-level data unavailable for this occupation; state-level data used (${state.areaLabel}).`;
    }
    return { cell: state, areaType: "state", reason };
  }

  if (national && isCompleteCell(national)) {
    const from = candidates.stateLabel ?? "this state";
    return {
      cell: national,
      areaType: "national",
      reason:
        `Neither metro- nor state-level data is publishable for this occupation in ${from}; ` +
        `national data used.`,
    };
  }

  return null; // no supported band — caller surfaces the honest "we can't" message
}
