import type { AreaType } from "@/lib/wage/types";
import { buildSeriesIds, type PercentileKey } from "./series";

const BLS_ENDPOINT = "https://api.bls.gov/publicAPI/v2/timeseries/data/";

export interface BlsFetchResult {
  year: number;
  values: Partial<Record<PercentileKey, number>>;
  /** True when BLS returned the series but suppressed/blank values. */
  suppressed: boolean;
}

/**
 * Fetch the five OEWS percentile series for one SOC × area from the BLS API.
 * Registered tier: 500 queries/day, 50 series/request — one call covers a
 * whole cell, and the cache (WageCell) means each cell is fetched at most
 * once per vintage.
 */
export async function fetchOewsCell(
  soc: string,
  areaType: AreaType,
  areaCode: string,
): Promise<BlsFetchResult | null> {
  const seriesMap = buildSeriesIds(soc, areaType, areaCode);
  const ids = Object.values(seriesMap);
  const idToKey = new Map(
    Object.entries(seriesMap).map(([k, v]) => [v, k as PercentileKey]),
  );

  const res = await fetch(BLS_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      seriesid: ids,
      latest: true,
      registrationkey: process.env.BLS_API_KEY,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`BLS API HTTP ${res.status}`);

  const data = (await res.json()) as {
    status: string;
    message?: string[];
    Results?: {
      series?: Array<{
        seriesID: string;
        data?: Array<{ year: string; value: string }>;
      }>;
    };
  };
  if (data.status !== "REQUEST_SUCCEEDED") {
    throw new Error(`BLS API: ${data.status} ${data.message?.join("; ") ?? ""}`);
  }

  const values: Partial<Record<PercentileKey, number>> = {};
  let year = 0;
  for (const series of data.Results?.series ?? []) {
    const key = idToKey.get(series.seriesID);
    const point = series.data?.[0];
    if (!key || !point) continue;
    const n = Number(point.value);
    if (Number.isFinite(n) && n > 0) {
      values[key] = n;
      year = Math.max(year, Number(point.year));
    }
  }

  if (year === 0) return null; // series unknown to BLS (bad area/occ combo)
  const complete = (["p10", "p25", "p50", "p75", "p90"] as const).every(
    (k) => values[k] != null,
  );
  return { year, values, suppressed: !complete };
}
