import { describe, expect, it } from "vitest";
import { percentileValue, isCompleteCell } from "./percentiles";
import {
  AdjustmentError,
  applyAdjustments,
  annualToHourly,
  computeBand,
  EXECUTIVE_CAVEAT,
  hourlyToAnnual,
  roundForDisplay,
} from "./band";
import { resolveFallback } from "./fallback";
import type { Percentiles, WageCellLike } from "./types";

/**
 * Golden fixture: First-Line Supervisors of Mechanics (49-1011),
 * Spokane-Spokane Valley MSA — the demo scenario. Values match the
 * seeded fixture cells (source: src/data/wage-fixtures.ts, factor 0.94).
 */
const SPOKANE_49_1011: Percentiles = {
  p10: 45100,
  p25: 55000,
  p50: 70500,
  p75: 87400,
  p90: 105300,
};

describe("percentileValue interpolation", () => {
  it("returns exact values at published points", () => {
    expect(percentileValue(SPOKANE_49_1011, 10)).toBe(45100);
    expect(percentileValue(SPOKANE_49_1011, 25)).toBe(55000);
    expect(percentileValue(SPOKANE_49_1011, 50)).toBe(70500);
    expect(percentileValue(SPOKANE_49_1011, 75)).toBe(87400);
    expect(percentileValue(SPOKANE_49_1011, 90)).toBe(105300);
  });

  it("interpolates linearly between points (p40 between p25 and p50)", () => {
    // p40 = p25 + (40-25)/(50-25) * (p50-p25) = 55000 + 0.6 * 15500 = 64300
    expect(percentileValue(SPOKANE_49_1011, 40)).toBeCloseTo(64300, 5);
  });

  it("clamps outside the published envelope — never extrapolates", () => {
    expect(percentileValue(SPOKANE_49_1011, 5)).toBe(45100);
    expect(percentileValue(SPOKANE_49_1011, 95)).toBe(105300);
  });
});

describe("computeBand level positioning", () => {
  it("entry = 10th–40th percentile", () => {
    const b = computeBand(SPOKANE_49_1011, "entry");
    expect(b.min).toBe(45100);
    expect(b.max).toBeCloseTo(64300, 5);
    expect(b.lowPercentile).toBe(10);
    expect(b.highPercentile).toBe(40);
  });

  it("mid = 25th–75th percentile", () => {
    const b = computeBand(SPOKANE_49_1011, "mid");
    expect(b.min).toBe(55000);
    expect(b.max).toBe(87400);
  });

  it("senior = 50th–90th percentile", () => {
    const b = computeBand(SPOKANE_49_1011, "senior");
    expect(b.min).toBe(70500);
    expect(b.max).toBe(105300);
    expect(b.midpoint).toBe((70500 + 105300) / 2);
    expect(b.adjusted).toBe(false);
  });

  it("executive = 75th–90th with survey-data caveat", () => {
    const b = computeBand(SPOKANE_49_1011, "executive");
    expect(b.min).toBe(87400);
    expect(b.max).toBe(105300);
    expect(b.notes).toContain(EXECUTIVE_CAVEAT);
  });
});

describe("applyAdjustments guardrails", () => {
  const senior = computeBand(SPOKANE_49_1011, "senior");

  it("no-ops when no overrides given", () => {
    expect(applyAdjustments(senior, SPOKANE_49_1011, {})).toBe(senior);
  });

  it("tightening inside the band is allowed and logged", () => {
    const b = applyAdjustments(senior, SPOKANE_49_1011, {
      minOverride: 75000,
      maxOverride: 95000,
    });
    expect(b.min).toBe(75000);
    expect(b.max).toBe(95000);
    expect(b.adjusted).toBe(true);
    expect(b.notes.some((n) => n.startsWith("Manual adjustment"))).toBe(true);
    expect(b.notes.some((n) => n.includes("tightened"))).toBe(true);
  });

  it("widening within the p10–p90 envelope is allowed and logged", () => {
    const b = applyAdjustments(senior, SPOKANE_49_1011, { minOverride: 60000 });
    expect(b.min).toBe(60000);
    expect(b.adjusted).toBe(true);
  });

  it("max above p90 (within +10%) carries a mandatory on-report note", () => {
    const b = applyAdjustments(senior, SPOKANE_49_1011, { maxOverride: 110000 });
    expect(b.notes.some((n) => n.includes("beyond the published 90th percentile"))).toBe(true);
  });

  it("rejects a minimum below the 10th percentile", () => {
    expect(() =>
      applyAdjustments(senior, SPOKANE_49_1011, { minOverride: 40000 }),
    ).toThrow(AdjustmentError);
  });

  it("rejects a maximum beyond 10% over the 90th percentile", () => {
    expect(() =>
      applyAdjustments(senior, SPOKANE_49_1011, { maxOverride: 120000 }),
    ).toThrow(AdjustmentError);
  });

  it("rejects inverted bands", () => {
    expect(() =>
      applyAdjustments(senior, SPOKANE_49_1011, {
        minOverride: 90000,
        maxOverride: 80000,
      }),
    ).toThrow(AdjustmentError);
  });
});

describe("hourly conversion (2,080 hours)", () => {
  it("annual → hourly", () => {
    expect(annualToHourly(70500)).toBeCloseTo(33.89, 2);
    expect(annualToHourly(104000)).toBe(50);
  });
  it("hourly → annual", () => {
    expect(hourlyToAnnual(50)).toBe(104000);
    expect(hourlyToAnnual(33.89)).toBe(70491);
  });
  it("display rounding to nearest $500", () => {
    expect(roundForDisplay(70499)).toBe(70500);
    expect(roundForDisplay(105300)).toBe(105500);
    expect(roundForDisplay(105200)).toBe(105000);
  });
});

function cell(over: Partial<WageCellLike>): WageCellLike {
  return {
    socCode: "51-1011",
    areaType: "msa",
    areaCode: "44060",
    areaLabel: "Spokane-Spokane Valley, WA",
    year: 2024,
    p10: 40000,
    p25: 50000,
    p50: 62000,
    p75: 77000,
    p90: 94000,
    suppressed: false,
    source: "fixture",
    ...over,
  };
}

describe("fallback chain MSA → state → national", () => {
  const stateCell = cell({ areaType: "state", areaCode: "WA", areaLabel: "Washington" });
  const nationalCell = cell({ areaType: "national", areaCode: "US", areaLabel: "United States" });

  it("uses the metro cell when complete", () => {
    const r = resolveFallback({ msa: cell({}), state: stateCell, national: nationalCell });
    expect(r?.areaType).toBe("msa");
    expect(r?.reason).toContain("Metro-level data used");
  });

  it("suppressed metro falls back to state, with the suppression explained", () => {
    const suppressed = cell({ suppressed: true, p10: null, p25: null, p50: null, p75: null, p90: null });
    const r = resolveFallback({
      msa: suppressed,
      state: stateCell,
      national: nationalCell,
      metroLabel: "Spokane-Spokane Valley, WA",
    });
    expect(r?.areaType).toBe("state");
    expect(r?.reason).toContain("suppresses");
    expect(r?.reason).toContain("Spokane");
  });

  it("no metro for location → state, labeled as such", () => {
    const r = resolveFallback({
      state: stateCell,
      national: nationalCell,
      noMetroForLocation: true,
    });
    expect(r?.areaType).toBe("state");
    expect(r?.reason).toContain("No metro-area series");
  });

  it("missing state falls to national", () => {
    const r = resolveFallback({ national: nationalCell, stateLabel: "Washington" });
    expect(r?.areaType).toBe("national");
    expect(r?.reason).toContain("national data used");
  });

  it("returns null when nothing is publishable (honest failure)", () => {
    expect(resolveFallback({})).toBeNull();
  });

  it("partial cells (missing percentiles) are not usable", () => {
    expect(isCompleteCell(cell({ p75: null }))).toBe(false);
    const r = resolveFallback({ msa: cell({ p75: null }), state: stateCell });
    expect(r?.areaType).toBe("state");
  });
});
