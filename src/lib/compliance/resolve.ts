import { db } from "@/lib/db";
import type { ComplianceRule } from "@prisma/client";

/** Cities that trigger the NYC local law on top of NY state law. */
const NYC_CITIES = ["new york", "nyc", "brooklyn", "queens", "manhattan", "bronx", "staten island"];

export function locationIsNyc(locationInput: string): boolean {
  const city = locationInput.toLowerCase().split(",")[0].trim();
  return NYC_CITIES.some((c) => city === c || city.startsWith(c));
}

/** Latest version per jurisdiction, split into effective vs upcoming. */
export async function getLatestRules(now = new Date()): Promise<{
  effective: Map<string, ComplianceRule>;
  upcoming: ComplianceRule[];
}> {
  const all = await db.complianceRule.findMany({ orderBy: { version: "desc" } });
  const effective = new Map<string, ComplianceRule>();
  const latestAny = new Map<string, ComplianceRule>();
  for (const r of all) {
    if (!latestAny.has(r.jurisdiction)) latestAny.set(r.jurisdiction, r);
    if (r.effectiveDate <= now && !effective.has(r.jurisdiction)) {
      effective.set(r.jurisdiction, r);
    }
  }
  const upcoming = [...latestAny.values()].filter((r) => r.effectiveDate > now);
  return { effective, upcoming };
}

/**
 * Rules within 90 days of taking effect — drives the auto-warn banner
 * (effective_date-aware banner, e.g. Delaware 2027).
 */
export function rulesWithin90Days(upcoming: ComplianceRule[], now = new Date()): ComplianceRule[] {
  const horizon = new Date(now.getTime() + 90 * 24 * 3600 * 1000);
  return upcoming.filter((r) => r.effectiveDate <= horizon);
}

/**
 * Restrictiveness ordering for multi-jurisdiction reports
 * (most-restrictive-first): posting mandate > benefits disclosure > lower
 * employer-size threshold.
 */
export function restrictivenessScore(r: ComplianceRule): number {
  let score = 0;
  if (r.requiresRange) score += 4;
  if (r.benefitsDisclosure) score += 2;
  if (r.employerSizeThreshold != null) {
    if (r.employerSizeThreshold <= 1) score += 1;
    else if (r.employerSizeThreshold <= 10) score += 0.5;
  }
  return score;
}

export interface JurisdictionResolution {
  /** Applicable rules, most restrictive first. */
  rules: ComplianceRule[];
  /** The work-location jurisdiction(s) — vs. added by the remote prompt. */
  workJurisdictions: string[];
  /** Jurisdictions included because the posting is remote-eligible. */
  remoteJurisdictions: string[];
  /** Upcoming rules within 90 days (banner). */
  upcomingSoon: ComplianceRule[];
}

/**
 * Resolve applicable jurisdictions for a posting:
 * work state (+ NYC when the city is NYC, + MSA-spanning states), plus every
 * remote-reach jurisdiction when the posting is remote-eligible.
 */
export async function resolveJurisdictions(opts: {
  state: string;
  locationInput: string;
  metroOtherStates?: string[];
  remoteEligible: boolean;
}): Promise<JurisdictionResolution> {
  const { effective, upcoming } = await getLatestRules();

  const work = new Set<string>([opts.state]);
  if (locationIsNyc(opts.locationInput)) work.add("NYC");

  const remote = new Set<string>();
  if (opts.remoteEligible) {
    for (const [code, rule] of effective) {
      if (rule.remoteReach && !work.has(code)) remote.add(code);
    }
  }

  const applicable = [...work, ...remote]
    .map((code) => effective.get(code))
    .filter((r): r is ComplianceRule => Boolean(r))
    .sort((a, b) => restrictivenessScore(b) - restrictivenessScore(a));

  return {
    rules: applicable,
    workJurisdictions: [...work].filter((c) => effective.has(c)),
    remoteJurisdictions: [...remote],
    upcomingSoon: rulesWithin90Days(upcoming),
  };
}
