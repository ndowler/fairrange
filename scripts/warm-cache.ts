/**
 * CLI cache warmer — same behavior as /api/cron/warm for local/manual runs:
 *   npm run warm-cache
 */
import { PrismaClient } from "@prisma/client";

async function main() {
  if (!process.env.BLS_API_KEY) {
    console.log("Demo mode (no BLS_API_KEY) — fixture cells are seeded via `npm run db:seed`; nothing to warm.");
    return;
  }
  const { getWageCell } = await import("../src/lib/bls/cache");
  const { METROS } = await import("../src/data/metros");
  const { OCCUPATIONS } = await import("../src/data/occupations");
  const db = new PrismaClient();

  const learned = await db.socTitleMap.findMany({ orderBy: { confirmCount: "desc" }, take: 30 });
  const socs = [...new Set([...learned.map((l) => l.socCode), ...OCCUPATIONS.map((o) => o.soc)])].slice(0, 30);

  let used = 0;
  for (const soc of socs) {
    for (const metro of METROS.slice(0, 10)) {
      if (used >= 300) break;
      used++;
      const cell = await getWageCell(soc, "msa", metro.cbsa, metro.name);
      console.log(`${soc} × ${metro.name}: ${cell ? (cell.suppressed ? "suppressed" : "ok") : "no data"}`);
    }
  }
  await db.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
