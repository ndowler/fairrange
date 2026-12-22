import { STATE_FIPS } from "@/data/metros";
import type { AreaType } from "@/lib/wage/types";

/**
 * OEWS series-ID construction for the BLS Public Data API v2.
 *
 * Format (survey OE): OEU + area_type(1) + area_code(7) + industry(6) + occupation(6) + datatype(2)
 *   area_type: N national, S state, M metropolitan area
 *   industry:  000000 = cross-industry
 *   datatypes: 11–15 = annual 10th/25th/median/75th/90th percentile wages
 *
 * NOTE: verify against https://www.bls.gov/help/hlpforma.htm#OE at live
 * integration (M0 data spike) — demo mode never calls this.
 */
const PERCENTILE_DATATYPES = { p10: "11", p25: "12", p50: "13", p75: "14", p90: "15" } as const;

export type PercentileKey = keyof typeof PERCENTILE_DATATYPES;

export function areaParams(areaType: AreaType, areaCode: string): { typeChar: string; code7: string } {
  switch (areaType) {
    case "national":
      return { typeChar: "N", code7: "0000000" };
    case "state": {
      const fips = STATE_FIPS[areaCode];
      if (!fips) throw new Error(`Unknown state postal code: ${areaCode}`);
      return { typeChar: "S", code7: `${fips}00000` };
    }
    case "msa":
      return { typeChar: "M", code7: areaCode.padStart(7, "0") };
  }
}

export function buildSeriesIds(
  soc: string,
  areaType: AreaType,
  areaCode: string,
): Record<PercentileKey, string> {
  const occ = soc.replace("-", "");
  const { typeChar, code7 } = areaParams(areaType, areaCode);
  const out = {} as Record<PercentileKey, string>;
  for (const [key, dt] of Object.entries(PERCENTILE_DATATYPES)) {
    out[key as PercentileKey] = `OEU${typeChar}${code7}000000${occ}${dt}`;
  }
  return out;
}
