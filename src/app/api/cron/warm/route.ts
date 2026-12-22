import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { integrations } from "@/lib/env";
import { getWageCell } from "@/lib/bls/cache";
import { METROS } from "@/data/metros";
import { OCCUPATIONS } from "@/data/occupations";

export const runtime = "nodejs";
export const maxDuration = 300;

/**
 * Nightly cache warmer: pre-fetches the most-requested SOC×area
 * combos so user requests stay on the <10s cache-hit path and daily BLS
 * usage stays trivially inside the 500-query limit. Wire to Vercel Cron
 * (vercel.json) with CRON_SECRET.
 */
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!integrations.bls) {
    return NextResponse.json({ ok: true, note: "Demo mode — fixtures already seeded, nothing to warm." });
  }

  // Most-confirmed titles first (learned demand), then the bundled index.
  const learned = await db.socTitleMap.findMany({
    orderBy: { confirmCount: "desc" },
    take: 30,
  });
  const socs = [
    ...new Set([...learned.map((l) => l.socCode), ...OCCUPATIONS.map((o) => o.soc)]),
  ].slice(0, 30);

  // Budget: stay well under 500 queries/day. One query per cell.
  const BUDGET = 300;
  let used = 0;
  let warmed = 0;
  outer: for (const soc of socs) {
    for (const metro of METROS.slice(0, 10)) {
      if (used >= BUDGET) break outer;
      used++;
      const cell = await getWageCell(soc, "msa", metro.cbsa, metro.name);
      if (cell) warmed++;
    }
  }

  return NextResponse.json({ ok: true, queriesUsed: used, cellsWarm: warmed });
}
