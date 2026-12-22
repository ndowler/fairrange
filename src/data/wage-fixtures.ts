/**
 * Demo-mode wage fixtures, shaped like BLS OEWS percentile cells.
 *
 * IMPORTANT: these are ILLUSTRATIVE numbers for local/demo use, not real OEWS
 * pulls. Every cell is stored with source="fixture" and the UI labels demo
 * mode. With a BLS_API_KEY set, cache misses fetch real OEWS series instead
 * and are stored with source="bls-api".
 *
 * National rows are hand-set at plausible magnitudes; metro/state rows derive
 * from a cost-of-labor factor so the fallback chain, level positioning, and
 * report flows behave realistically across geographies.
 */

import { METROS } from "./metros";

export const FIXTURE_VINTAGE_YEAR = 2024; // displayed as "OEWS May 2024 (fixture)"

interface NationalRow {
  soc: string;
  p: [number, number, number, number, number]; // p10, p25, p50, p75, p90 annual USD
}

const NATIONAL: NationalRow[] = [
  { soc: "49-1011", p: [48000, 58500, 75000, 93000, 112000] },
  { soc: "43-1011", p: [38000, 46500, 58000, 72500, 88000] },
  { soc: "11-3121", p: [76000, 98000, 130000, 170000, 215000] },
  { soc: "13-1071", p: [45000, 55000, 70000, 89000, 110000] },
  { soc: "43-3031", p: [32000, 39000, 47500, 58500, 70500] },
  { soc: "13-2011", p: [50000, 62000, 79000, 102000, 133000] },
  { soc: "29-1141", p: [63000, 76000, 93000, 115000, 140000] },
  { soc: "31-9092", p: [32000, 37000, 43000, 50000, 58000] },
  { soc: "29-2052", p: [32000, 37000, 43500, 51000, 60000] },
  { soc: "51-1011", p: [42000, 52000, 65000, 81000, 99000] },
  { soc: "11-1021", p: [46000, 65000, 101000, 160000, 220000] },
  { soc: "43-4051", p: [29000, 34000, 40000, 49000, 60000] },
  { soc: "43-6014", p: [31000, 37000, 44000, 53000, 63000] },
  { soc: "41-3091", p: [34000, 45000, 62000, 88000, 122000] },
  { soc: "15-1252", p: [78000, 100000, 130000, 165000, 205000] },
  { soc: "43-5071", p: [31000, 37000, 43500, 52000, 62000] },
  { soc: "37-1011", p: [33000, 39000, 47000, 57000, 68000] },
  { soc: "35-1012", p: [31000, 36000, 42000, 50000, 60000] },
  { soc: "23-2011", p: [42000, 50000, 62000, 78000, 96000] },
  { soc: "13-1161", p: [42000, 54000, 72000, 97000, 128000] },
];

/** Cost-of-labor factors by CBSA (fixture derivation only). */
const METRO_FACTOR: Record<string, number> = {
  "42660": 1.18, "44060": 0.94, "19740": 1.08, "16980": 1.04, "35620": 1.15,
  "31080": 1.1, "41860": 1.28, "40900": 1.05, "41740": 1.08, "14460": 1.15,
  "47900": 1.12, "33460": 1.05, "26420": 1.0, "19100": 1.02, "38060": 1.0,
  "12060": 1.0, "33100": 0.97, "38900": 1.06, "29820": 0.96, "12580": 1.04,
  "25540": 1.05, "39300": 1.02, "15540": 1.0, "46520": 1.02, "36420": 0.9,
};

const STATE_FACTOR: Record<string, number> = {
  WA: 1.1, CO: 1.05, IL: 1.01, NY: 1.08, CA: 1.15, MA: 1.12, DC: 1.15,
  MN: 1.03, TX: 0.98, AZ: 0.98, GA: 0.97, FL: 0.95, OR: 1.04, NV: 0.95,
  MD: 1.04, CT: 1.06, RI: 1.01, VT: 0.99, HI: 1.0, NJ: 1.08, OK: 0.88,
};

/**
 * Cells deliberately marked suppressed to exercise the fallback chain
 * (BLS suppresses cells with insufficient sample).
 */
const SUPPRESSED: Array<{ soc: string; areaType: "msa" | "state"; areaCode: string }> = [
  { soc: "51-1011", areaType: "msa", areaCode: "44060" }, // production supervisors, Spokane → falls back to WA
  { soc: "11-3121", areaType: "msa", areaCode: "15540" }, // HR managers, Burlington VT → falls back to VT
  { soc: "23-2011", areaType: "msa", areaCode: "36420" }, // paralegals, OKC → falls back to OK
];

export interface FixtureCell {
  socCode: string;
  areaType: "msa" | "state" | "national";
  areaCode: string;
  areaLabel: string;
  year: number;
  p10: number | null;
  p25: number | null;
  p50: number | null;
  p75: number | null;
  p90: number | null;
  suppressed: boolean;
}

const round100 = (n: number) => Math.round(n / 100) * 100;

function isSuppressed(soc: string, areaType: string, areaCode: string): boolean {
  return SUPPRESSED.some(
    (s) => s.soc === soc && s.areaType === areaType && s.areaCode === areaCode,
  );
}

export function buildFixtureCells(): FixtureCell[] {
  const cells: FixtureCell[] = [];
  for (const row of NATIONAL) {
    const mk = (
      areaType: "msa" | "state" | "national",
      areaCode: string,
      areaLabel: string,
      factor: number,
    ): FixtureCell => {
      const suppressed = isSuppressed(row.soc, areaType, areaCode);
      const [p10, p25, p50, p75, p90] = row.p.map((v) => round100(v * factor));
      return {
        socCode: row.soc,
        areaType,
        areaCode,
        areaLabel,
        year: FIXTURE_VINTAGE_YEAR,
        p10: suppressed ? null : p10,
        p25: suppressed ? null : p25,
        p50: suppressed ? null : p50,
        p75: suppressed ? null : p75,
        p90: suppressed ? null : p90,
        suppressed,
      };
    };

    cells.push(mk("national", "US", "United States", 1));
    for (const [state, factor] of Object.entries(STATE_FACTOR)) {
      cells.push(mk("state", state, stateLabel(state), factor));
    }
    for (const metro of METROS) {
      const factor = METRO_FACTOR[metro.cbsa] ?? 1;
      cells.push(mk("msa", metro.cbsa, metro.name, factor));
    }
  }
  return cells;
}

function stateLabel(postal: string): string {
  // avoid importing STATES to keep this module seed-friendly; label is cosmetic
  const names: Record<string, string> = {
    WA: "Washington", CO: "Colorado", IL: "Illinois", NY: "New York",
    CA: "California", MA: "Massachusetts", DC: "District of Columbia",
    MN: "Minnesota", TX: "Texas", AZ: "Arizona", GA: "Georgia", FL: "Florida",
    OR: "Oregon", NV: "Nevada", MD: "Maryland", CT: "Connecticut",
    RI: "Rhode Island", VT: "Vermont", HI: "Hawaii", NJ: "New Jersey",
    OK: "Oklahoma",
  };
  return names[postal] ?? postal;
}
