import type { Percentiles } from "./types";

/** The percentile points OEWS publishes. */
const KNOWN: Array<[number, keyof Percentiles]> = [
  [10, "p10"],
  [25, "p25"],
  [50, "p50"],
  [75, "p75"],
  [90, "p90"],
];

/**
 * Wage value at an arbitrary percentile via linear interpolation between the
 * published OEWS points. Targets outside [10, 90] clamp to the envelope —
 * we never extrapolate beyond published government data.
 */
export function percentileValue(p: Percentiles, target: number): number {
  if (target <= 10) return p.p10;
  if (target >= 90) return p.p90;

  for (let i = 0; i < KNOWN.length - 1; i++) {
    const [loPct, loKey] = KNOWN[i];
    const [hiPct, hiKey] = KNOWN[i + 1];
    if (target >= loPct && target <= hiPct) {
      const lo = p[loKey];
      const hi = p[hiKey];
      const t = (target - loPct) / (hiPct - loPct);
      return lo + t * (hi - lo);
    }
  }
  /* istanbul ignore next -- unreachable given clamps above */
  return p.p50;
}

/** True when all five published percentiles are present (cell usable). */
export function isCompleteCell(cell: {
  p10: number | null;
  p25: number | null;
  p50: number | null;
  p75: number | null;
  p90: number | null;
  suppressed: boolean;
}): cell is {
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
  suppressed: boolean;
} {
  return (
    !cell.suppressed &&
    cell.p10 != null &&
    cell.p25 != null &&
    cell.p50 != null &&
    cell.p75 != null &&
    cell.p90 != null
  );
}
