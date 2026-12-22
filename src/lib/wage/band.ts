import { percentileValue } from "./percentiles";
import {
  HOURS_PER_YEAR,
  type Adjustments,
  type Band,
  type Level,
  type Percentiles,
} from "./types";

/**
 * Experience-positioning defaults. Methodology decision —
 * flagged for a comp professional's sanity check.
 */
export const LEVEL_RULES: Record<Level, { low: number; high: number; label: string }> = {
  entry: { low: 10, high: 40, label: "Entry: 10th–40th percentile" },
  mid: { low: 25, high: 75, label: "Mid: 25th–75th percentile" },
  senior: { low: 50, high: 90, label: "Senior: 50th–90th percentile" },
  executive: { low: 75, high: 90, label: "Executive: 75th–90th percentile" },
};

export const EXECUTIVE_CAVEAT =
  "Government wage data thins above the 90th percentile. For executive roles, " +
  "consider supplementing with survey data; this band tops out at the published 90th percentile.";

/**
 * Manual adjustments may extend up to this factor beyond the published
 * envelope's top (p90) before being rejected outright; anything beyond p10/p90
 * carries a mandatory on-report note. Below p10 is never allowed — a floor
 * under the 10th percentile is not supported by this data.
 */
export const ENVELOPE_OVERSHOOT = 1.1;

export class AdjustmentError extends Error {}

/** Compute the default band for a level from an OEWS percentile cell. */
export function computeBand(p: Percentiles, level: Level): Band {
  const rule = LEVEL_RULES[level];
  const min = percentileValue(p, rule.low);
  const max = percentileValue(p, rule.high);
  const notes: string[] = [];
  if (level === "executive") notes.push(EXECUTIVE_CAVEAT);
  return {
    min,
    max,
    lowPercentile: rule.low,
    highPercentile: rule.high,
    midpoint: (min + max) / 2,
    notes,
    adjusted: false,
  };
}

/**
 * Apply user adjustments under guardrails:
 *  - tightening inside the default band: allowed, logged;
 *  - widening within the published p10–p90 envelope: allowed, logged with note;
 *  - above p90 (≤ +10%): allowed with a prominent on-report note;
 *  - below p10 or beyond +10% over p90: rejected.
 * Every accepted adjustment is recorded in the band's notes (audit trail).
 */
export function applyAdjustments(
  band: Band,
  envelope: Percentiles,
  adj: Adjustments,
): Band {
  const min = adj.minOverride ?? band.min;
  const max = adj.maxOverride ?? band.max;
  if (adj.minOverride == null && adj.maxOverride == null) return band;

  if (min <= 0 || max <= 0) throw new AdjustmentError("Adjusted values must be positive.");
  if (min >= max) throw new AdjustmentError("Band minimum must be below its maximum.");
  if (min < envelope.p10) {
    throw new AdjustmentError(
      `Minimum cannot go below the 10th percentile ($${Math.round(envelope.p10).toLocaleString()}) — ` +
        "a lower floor is not supported by this data.",
    );
  }
  if (max > envelope.p90 * ENVELOPE_OVERSHOOT) {
    throw new AdjustmentError(
      `Maximum cannot exceed 10% above the 90th percentile ($${Math.round(envelope.p90 * ENVELOPE_OVERSHOOT).toLocaleString()}).`,
    );
  }

  const notes = [...band.notes];
  const fmt = (n: number) => `$${Math.round(n).toLocaleString()}`;
  notes.push(
    `Manual adjustment: band set to ${fmt(min)}–${fmt(max)} ` +
      `(level default was ${fmt(band.min)}–${fmt(band.max)}).`,
  );
  if (max > envelope.p90) {
    notes.push(
      `NOTE: the adjusted maximum (${fmt(max)}) extends beyond the published 90th percentile ` +
        `(${fmt(envelope.p90)}). The portion above the 90th percentile is not supported by government data.`,
    );
  }
  if (min > band.min || max < band.max) {
    notes.push("Band was tightened within the published percentile envelope.");
  }

  return {
    ...band,
    min,
    max,
    midpoint: (min + max) / 2,
    notes,
    adjusted: true,
  };
}

/** Annual → hourly at 2,080 hours/year, rounded to cents. */
export function annualToHourly(annual: number): number {
  return Math.round((annual / HOURS_PER_YEAR) * 100) / 100;
}

/** Hourly → annual at 2,080 hours/year, rounded to whole dollars. */
export function hourlyToAnnual(hourly: number): number {
  return Math.round(hourly * HOURS_PER_YEAR);
}

/** Presentation rounding: nearest $500 annual (raw values stay in the audit trail). */
export function roundForDisplay(annual: number): number {
  return Math.round(annual / 500) * 500;
}
