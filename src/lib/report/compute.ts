import { getWageDataWithFallback, vintageLabel } from "@/lib/bls/cache";
import { resolveJurisdictions } from "@/lib/compliance/resolve";
import { resolveLocation, type ResolvedLocation } from "@/data/metros";
import {
  applyAdjustments,
  computeBand,
  annualToHourly,
  roundForDisplay,
} from "@/lib/wage/band";
import type { Adjustments, Band, Level, WageCellLike } from "@/lib/wage/types";
import type { ComplianceRule } from "@prisma/client";

export interface ComputedRange {
  location: ResolvedLocation;
  cell: WageCellLike;
  areaTypeUsed: string;
  fallbackReason: string;
  vintage: string;
  band: Band;
  display: {
    min: number;
    max: number;
    hourlyMin: number;
    hourlyMax: number;
  };
  compliance: {
    rules: ComplianceRule[];
    workJurisdictions: string[];
    remoteJurisdictions: string[];
    upcomingSoon: ComplianceRule[];
  };
}

export class RangeError extends Error {
  constructor(
    message: string,
    public code: "bad-location" | "no-data",
  ) {
    super(message);
  }
}

/**
 * The one range pipeline (used by preview AND report generation so both are
 * always consistent): location → wage cell w/ fallback chain → level band →
 * guarded adjustments → jurisdiction resolution. Deterministic end to end.
 */
export async function computeRange(input: {
  soc: string;
  socTitle: string;
  locationInput: string;
  level: Level;
  remoteEligible: boolean;
  adjustments?: Adjustments;
}): Promise<ComputedRange> {
  const location = resolveLocation(input.locationInput);
  if (!location) {
    throw new RangeError(
      `Could not resolve "${input.locationInput}" to a US state. Use "City, ST" or a state name.`,
      "bad-location",
    );
  }

  const fallback = await getWageDataWithFallback(input.soc, location.metro, location.state);
  if (!fallback) {
    throw new RangeError(
      `We can't produce a documented band for ${input.socTitle} in ${location.stateName}: ` +
        `BLS does not publish usable wage percentiles for this combination at metro, state, or ` +
        `national level. We won't fabricate a number.`,
      "no-data",
    );
  }

  const cell = fallback.cell;
  const percentiles = {
    p10: cell.p10!,
    p25: cell.p25!,
    p50: cell.p50!,
    p75: cell.p75!,
    p90: cell.p90!,
  };
  let band = computeBand(percentiles, input.level);
  if (input.adjustments) band = applyAdjustments(band, percentiles, input.adjustments);

  const compliance = await resolveJurisdictions({
    state: location.state,
    locationInput: input.locationInput,
    metroOtherStates: location.metro?.otherStates,
    remoteEligible: input.remoteEligible,
  });

  return {
    location,
    cell,
    areaTypeUsed: fallback.areaType,
    fallbackReason: fallback.reason,
    vintage: vintageLabel(cell),
    band,
    display: {
      min: roundForDisplay(band.min),
      max: roundForDisplay(band.max),
      hourlyMin: annualToHourly(band.min),
      hourlyMax: annualToHourly(band.max),
    },
    compliance,
  };
}
