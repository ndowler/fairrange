import type { SocCandidate } from "./types";

/**
 * O*NET Web Services keyword search (live engine).
 * Docs: https://services.onetcenter.org/reference/online/search
 * License requires attribution — baked into the report template and footer.
 */
export async function onetSearch(title: string): Promise<SocCandidate[]> {
  const user = process.env.ONET_USERNAME!;
  const pass = process.env.ONET_PASSWORD!;
  const url = `https://services.onetcenter.org/ws/online/search?keyword=${encodeURIComponent(title)}&end=10`;

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      Authorization: "Basic " + Buffer.from(`${user}:${pass}`).toString("base64"),
      "User-Agent": "FairRange/1.0",
    },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`O*NET search failed: ${res.status}`);

  const data = (await res.json()) as {
    occupation?: Array<{ code: string; title: string; relevance_score?: number }>;
  };
  const occs = data.occupation ?? [];
  if (occs.length === 0) return [];

  const maxRel = Math.max(...occs.map((o) => o.relevance_score ?? 1));
  const bySoc = new Map<string, SocCandidate>();
  for (const o of occs) {
    // O*NET-SOC codes are "49-1011.00" — collapse detail codes to base SOC.
    const soc = o.code.split(".")[0];
    const confidence = Math.round(((o.relevance_score ?? 1) / maxRel) * 0.95 * 100) / 100;
    if (!bySoc.has(soc)) {
      bySoc.set(soc, {
        soc,
        title: o.title.replace(/,\s*All Other$/, ""),
        confidence,
        why: `O*NET keyword match for "${title.trim()}".`,
      });
    }
  }
  return [...bySoc.values()].slice(0, 5);
}
