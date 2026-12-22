import { db } from "@/lib/db";
import { integrations } from "@/lib/env";
import { STATES, type Metro } from "@/data/metros";
import { resolveFallback } from "@/lib/wage/fallback";
import type { AreaType, FallbackResult, WageCellLike } from "@/lib/wage/types";
import { fetchOewsCell } from "./client";

/**
 * Cache-first wage lookup: WageCell rows are the cache, BLS is the
 * source of record. Demo mode serves seeded fixture cells; with BLS_API_KEY,
 * cache misses trigger a live fetch which is stored for all future requests.
 */
export async function getWageCell(
  soc: string,
  areaType: AreaType,
  areaCode: string,
  areaLabel: string,
): Promise<WageCellLike | null> {
  const cached = await db.wageCell.findFirst({
    where: { socCode: soc, areaType, areaCode },
    orderBy: { year: "desc" },
  });
  // SQLite has no enums, so Prisma types areaType as string; rows are only
  // ever written with AreaType values.
  if (cached) return cached as WageCellLike;

  if (!integrations.bls) return null;

  try {
    const fetched = await fetchOewsCell(soc, areaType, areaCode);
    if (!fetched) return null;
    return (await db.wageCell.upsert({
      where: {
        socCode_areaType_areaCode_year: {
          socCode: soc,
          areaType,
          areaCode,
          year: fetched.year,
        },
      },
      create: {
        socCode: soc,
        areaType,
        areaCode,
        areaLabel,
        year: fetched.year,
        p10: fetched.values.p10 ?? null,
        p25: fetched.values.p25 ?? null,
        p50: fetched.values.p50 ?? null,
        p75: fetched.values.p75 ?? null,
        p90: fetched.values.p90 ?? null,
        suppressed: fetched.suppressed,
        source: "bls-api",
      },
      update: {},
    })) as WageCellLike;
  } catch (err) {
    console.warn(`[bls] live fetch failed for ${soc} ${areaType}:${areaCode}:`, err);
    return null;
  }
}

/**
 * Full lookup with the documented MSA → state → national fallback chain.
 * Returns null only when no level is publishable (the honest-failure path).
 */
export async function getWageDataWithFallback(
  soc: string,
  metro: Metro | undefined,
  state: string,
): Promise<FallbackResult | null> {
  const stateName = STATES[state] ?? state;
  const [msaCell, stateCell, nationalCell] = await Promise.all([
    metro ? getWageCell(soc, "msa", metro.cbsa, metro.name) : Promise.resolve(null),
    getWageCell(soc, "state", state, stateName),
    getWageCell(soc, "national", "US", "United States"),
  ]);

  return resolveFallback({
    msa: msaCell,
    state: stateCell,
    national: nationalCell,
    noMetroForLocation: !metro,
    metroLabel: metro?.name,
    stateLabel: stateName,
  });
}

/** Vintage label shown everywhere the data appears. */
export function vintageLabel(cell: WageCellLike): string {
  const base = `BLS OEWS, May ${cell.year} estimates`;
  return cell.source === "fixture" ? `${base} (DEMO FIXTURE — not real OEWS data)` : base;
}
