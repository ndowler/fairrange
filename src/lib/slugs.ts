/** URL slugs for the programmatic state pages. */

const SLUGS: Record<string, string> = {
  CA: "california",
  CO: "colorado",
  CT: "connecticut",
  HI: "hawaii",
  IL: "illinois",
  MD: "maryland",
  MA: "massachusetts",
  MN: "minnesota",
  NV: "nevada",
  NJ: "new-jersey",
  NY: "new-york",
  NYC: "new-york-city",
  RI: "rhode-island",
  VT: "vermont",
  WA: "washington",
  DC: "district-of-columbia",
  DE: "delaware",
};

export function jurisdictionSlug(code: string): string {
  return SLUGS[code] ?? code.toLowerCase();
}

export function slugToJurisdiction(slug: string): string | undefined {
  return Object.entries(SLUGS).find(([, s]) => s === slug)?.[0];
}

export function allJurisdictionSlugs(): string[] {
  return Object.values(SLUGS);
}
