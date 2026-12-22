export interface Percentiles {
  p10: number;
  p25: number;
  p50: number;
  p75: number;
  p90: number;
}

export type Level = "entry" | "mid" | "senior" | "executive";
export type EmploymentType = "salaried" | "hourly";
export type AreaType = "msa" | "state" | "national";

export const LEVELS: Level[] = ["entry", "mid", "senior", "executive"];

/** Hours/year for hourly ⇄ annual conversion. */
export const HOURS_PER_YEAR = 2080;

export interface WageCellLike {
  socCode: string;
  areaType: AreaType;
  areaCode: string;
  areaLabel: string;
  year: number;
  p10: number | null;
  p25: number | null;
  p50: number | null;
  p75: number | null;
  p90: number | null;
  suppressed: boolean;
  source: string;
}

export interface Adjustments {
  minOverride?: number;
  maxOverride?: number;
}

export interface Band {
  /** Annual USD, raw (unrounded). */
  min: number;
  max: number;
  /** Percentile positions the band is anchored to, e.g. 50–90 for senior. */
  lowPercentile: number;
  highPercentile: number;
  /** Midpoint of the final band (used for cross-check). */
  midpoint: number;
  /** Human-readable notes that MUST appear on the report (adjustments, caveats). */
  notes: string[];
  /** True when the user manually adjusted the defaults. */
  adjusted: boolean;
}

export interface FallbackResult<C extends WageCellLike = WageCellLike> {
  cell: C;
  areaType: AreaType;
  /** Why this geography level was used — printed on the report. */
  reason: string;
}
