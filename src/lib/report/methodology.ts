import { LEVEL_RULES } from "@/lib/wage/band";
import type { Band, Level, WageCellLike } from "@/lib/wage/types";

export const METHODOLOGY_VERSION = "1.0";

/**
 * Plain-English methodology paragraph — fully deterministic (the LLM
 * never touches the numeric path; prose polish is optional and OFF for the
 * audit-trail text so what's filed is exactly what the code computed).
 */
export function buildMethodology(opts: {
  socCode: string;
  socTitle: string;
  level: Level;
  cell: WageCellLike;
  fallbackReason: string;
  vintage: string;
  band: Band;
}): string {
  const rule = LEVEL_RULES[opts.level];
  const lines = [
    (opts.cell.source === "fixture" ? "DEMO DATA: computed from made-up fixture numbers, not real survey data. In live mode: " : "") +
      `This range is derived from the U.S. Bureau of Labor Statistics Occupational Employment ` +
      `and Wage Statistics (OEWS) survey (${opts.vintage}) for occupation ${opts.socCode} ` +
      `(${opts.socTitle}).`,
    opts.fallbackReason,
    `OEWS publishes wages at the 10th, 25th, 50th (median), 75th, and 90th percentiles. ` +
      `For a ${opts.level}-level position, FairRange anchors the recommended band at the ` +
      `${rule.label.split(": ")[1]} of the published distribution (values between published ` +
      `percentiles are linearly interpolated).`,
    opts.band.adjusted
      ? `The band was then manually adjusted by the requester; every adjustment is listed in the ` +
        `audit trail below and was validated against guardrails (a band may be tightened freely, ` +
        `may not fall below the published 10th percentile, and may not exceed the published 90th ` +
        `percentile by more than 10% — any portion above the 90th percentile is explicitly noted).`
      : `No manual adjustments were applied; the band is the unmodified level-positioning default.`,
    `Hourly figures use a 2,080-hour work year. FairRange is government-data-anchored: it makes ` +
      `no real-time market-rate claims, and no proprietary multipliers are applied.`,
  ];
  return lines.join(" ");
}
