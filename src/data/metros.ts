/**
 * Location dataset for autocomplete + geography resolution.
 *
 * Metros are CBSA-coded (matches BLS OEWS area codes). A city that appears in
 * `cities` resolves to its metro; anything else resolves to the state, and the
 * report labels why (fallback chain: MSA → state → national).
 */

export interface Metro {
  /** 5-digit CBSA code, e.g. "44060" for Spokane. */
  cbsa: string;
  name: string;
  /** Primary state (postal) used for compliance jurisdiction. */
  state: string;
  /** Additional states the MSA spans (compliance prompt shows them). */
  otherStates: string[];
  /** Principal cities for autocomplete matching (lowercase). */
  cities: string[];
}

export const METROS: Metro[] = [
  { cbsa: "42660", name: "Seattle-Tacoma-Bellevue, WA", state: "WA", otherStates: [], cities: ["seattle", "tacoma", "bellevue", "everett", "kent", "renton"] },
  { cbsa: "44060", name: "Spokane-Spokane Valley, WA", state: "WA", otherStates: [], cities: ["spokane", "spokane valley"] },
  { cbsa: "19740", name: "Denver-Aurora-Lakewood, CO", state: "CO", otherStates: [], cities: ["denver", "aurora", "lakewood", "boulder"] },
  { cbsa: "16980", name: "Chicago-Naperville-Elgin, IL-IN-WI", state: "IL", otherStates: ["IN", "WI"], cities: ["chicago", "naperville", "elgin", "evanston"] },
  { cbsa: "35620", name: "New York-Newark-Jersey City, NY-NJ-PA", state: "NY", otherStates: ["NJ", "PA"], cities: ["new york", "nyc", "brooklyn", "queens", "manhattan", "bronx", "newark", "jersey city"] },
  { cbsa: "31080", name: "Los Angeles-Long Beach-Anaheim, CA", state: "CA", otherStates: [], cities: ["los angeles", "long beach", "anaheim", "santa monica", "pasadena"] },
  { cbsa: "41860", name: "San Francisco-Oakland-Berkeley, CA", state: "CA", otherStates: [], cities: ["san francisco", "oakland", "berkeley"] },
  { cbsa: "40900", name: "Sacramento-Roseville-Folsom, CA", state: "CA", otherStates: [], cities: ["sacramento", "roseville", "folsom"] },
  { cbsa: "41740", name: "San Diego-Chula Vista-Carlsbad, CA", state: "CA", otherStates: [], cities: ["san diego", "chula vista", "carlsbad"] },
  { cbsa: "14460", name: "Boston-Cambridge-Newton, MA-NH", state: "MA", otherStates: ["NH"], cities: ["boston", "cambridge", "newton", "quincy"] },
  { cbsa: "47900", name: "Washington-Arlington-Alexandria, DC-VA-MD-WV", state: "DC", otherStates: ["VA", "MD", "WV"], cities: ["washington", "washington dc", "arlington", "alexandria"] },
  { cbsa: "33460", name: "Minneapolis-St. Paul-Bloomington, MN-WI", state: "MN", otherStates: ["WI"], cities: ["minneapolis", "st. paul", "saint paul", "bloomington"] },
  { cbsa: "26420", name: "Houston-The Woodlands-Sugar Land, TX", state: "TX", otherStates: [], cities: ["houston", "the woodlands", "sugar land"] },
  { cbsa: "19100", name: "Dallas-Fort Worth-Arlington, TX", state: "TX", otherStates: [], cities: ["dallas", "fort worth", "plano", "irving"] },
  { cbsa: "38060", name: "Phoenix-Mesa-Chandler, AZ", state: "AZ", otherStates: [], cities: ["phoenix", "mesa", "chandler", "scottsdale", "tempe"] },
  { cbsa: "12060", name: "Atlanta-Sandy Springs-Alpharetta, GA", state: "GA", otherStates: [], cities: ["atlanta", "sandy springs", "alpharetta", "marietta"] },
  { cbsa: "33100", name: "Miami-Fort Lauderdale-Pompano Beach, FL", state: "FL", otherStates: [], cities: ["miami", "fort lauderdale", "pompano beach", "hialeah"] },
  { cbsa: "38900", name: "Portland-Vancouver-Hillsboro, OR-WA", state: "OR", otherStates: ["WA"], cities: ["portland", "hillsboro", "gresham", "vancouver wa"] },
  { cbsa: "29820", name: "Las Vegas-Henderson-Paradise, NV", state: "NV", otherStates: [], cities: ["las vegas", "henderson", "paradise"] },
  { cbsa: "12580", name: "Baltimore-Columbia-Towson, MD", state: "MD", otherStates: [], cities: ["baltimore", "columbia md", "towson"] },
  { cbsa: "25540", name: "Hartford-East Hartford-Middletown, CT", state: "CT", otherStates: [], cities: ["hartford", "east hartford", "middletown"] },
  { cbsa: "39300", name: "Providence-Warwick, RI-MA", state: "RI", otherStates: ["MA"], cities: ["providence", "warwick", "cranston"] },
  { cbsa: "15540", name: "Burlington-South Burlington, VT", state: "VT", otherStates: [], cities: ["burlington", "south burlington"] },
  { cbsa: "46520", name: "Urban Honolulu, HI", state: "HI", otherStates: [], cities: ["honolulu"] },
  { cbsa: "36420", name: "Oklahoma City, OK", state: "OK", otherStates: [], cities: ["oklahoma city", "edmond", "norman"] },
];

export const STATES: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California",
  CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa",
  KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland",
  MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri",
  MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey",
  NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio",
  OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina",
  SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont",
  VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
  DC: "District of Columbia",
};

/** BLS state FIPS codes for OEWS state-level series. */
export const STATE_FIPS: Record<string, string> = {
  AL: "01", AK: "02", AZ: "04", AR: "05", CA: "06", CO: "08", CT: "09", DE: "10",
  DC: "11", FL: "12", GA: "13", HI: "15", ID: "16", IL: "17", IN: "18", IA: "19",
  KS: "20", KY: "21", LA: "22", ME: "23", MD: "24", MA: "25", MI: "26", MN: "27",
  MS: "28", MO: "29", MT: "30", NE: "31", NV: "32", NH: "33", NJ: "34", NM: "35",
  NY: "36", NC: "37", ND: "38", OH: "39", OK: "40", OR: "41", PA: "42", RI: "44",
  SC: "45", SD: "46", TN: "47", TX: "48", UT: "49", VT: "50", VA: "51", WA: "53",
  WV: "54", WI: "55", WY: "56",
};

export interface ResolvedLocation {
  /** What the user typed / picked. */
  input: string;
  /** Metro if the city matched one. */
  metro?: Metro;
  /** Work state (postal) — drives compliance jurisdiction. */
  state: string;
  stateName: string;
}

/**
 * Resolve a "City, ST" or "ST"/state-name input to metro + state.
 * Returns null when the state can't be determined (UI blocks progress).
 */
export function resolveLocation(input: string): ResolvedLocation | null {
  const raw = input.trim();
  if (!raw) return null;
  const norm = raw.toLowerCase().replace(/\s+/g, " ");

  // "City, ST" | "City, State Name"
  const parts = norm.split(",").map((p) => p.trim());
  let state: string | undefined;
  let cityPart = parts[0];

  if (parts.length >= 2) {
    state = parseState(parts[parts.length - 1]);
  } else {
    // bare state? ("washington", "WA")
    const asState = parseState(norm);
    if (asState) {
      const name = STATES[asState];
      return { input: raw, state: asState, stateName: name };
    }
    cityPart = norm;
  }

  const metro = METROS.find((m) =>
    m.cities.some((c) => c === cityPart || cityPart.startsWith(c)),
  );
  if (metro && !state) state = metro.state;
  if (!state) return null;

  return { input: raw, metro, state, stateName: STATES[state] };
}

function parseState(s: string): string | undefined {
  const up = s.trim().toUpperCase();
  if (STATES[up]) return up;
  const byName = Object.entries(STATES).find(
    ([, name]) => name.toLowerCase() === s.trim().toLowerCase(),
  );
  return byName?.[0];
}

/** Autocomplete suggestions: "City, ST (Metro Name)" plus bare states. */
export function suggestLocations(query: string, limit = 8): string[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const out: string[] = [];
  for (const m of METROS) {
    for (const c of m.cities) {
      if (c.startsWith(q)) {
        out.push(`${titleCase(c)}, ${m.state}`);
        break;
      }
    }
    if (out.length >= limit) return out;
  }
  for (const [abbr, name] of Object.entries(STATES)) {
    if (name.toLowerCase().startsWith(q) || abbr.toLowerCase() === q) {
      out.push(name);
    }
    if (out.length >= limit) break;
  }
  return out.slice(0, limit);
}

function titleCase(s: string): string {
  return s.replace(/\b\w/g, (ch) => ch.toUpperCase());
}
