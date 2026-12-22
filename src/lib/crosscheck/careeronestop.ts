import { db } from "@/lib/db";
import { integrations } from "@/lib/env";

/** Midpoint divergence beyond this flags the report for review. */
export const DIVERGENCE_THRESHOLD = 0.2;

export function computeDivergence(ourMidpoint: number, theirMidpoint: number): number {
  if (ourMidpoint <= 0) return 0;
  return Math.abs(theirMidpoint - ourMidpoint) / ourMidpoint;
}

/**
 * CareerOneStop salary cross-check — quality signal, never a blocker.
 * Demo mode skips it entirely (no fabricated cross-checks). Any live failure
 * is swallowed: the report proceeds without a cross-check row.
 */
export async function runCrossCheck(
  reportRequestId: string,
  soc: string,
  locationState: string,
  ourMidpoint: number,
): Promise<void> {
  if (!integrations.careerOneStop) return;

  try {
    const userId = process.env.CAREERONESTOP_USER_ID!;
    const key = process.env.CAREERONESTOP_API_KEY!;
    const onetCode = `${soc}.00`;
    const url = `https://api.careeronestop.org/v1/comparesalaries/${userId}/wage?keyword=${encodeURIComponent(onetCode)}&location=${encodeURIComponent(locationState)}&enableMetaData=false`;
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`CareerOneStop HTTP ${res.status}`);

    const data = (await res.json()) as {
      OccupationDetail?: {
        Wages?: {
          NationalWagesList?: Array<{ RateType: string; Median?: string }>;
          StateWagesList?: Array<{ RateType: string; Median?: string }>;
        };
      };
    };
    const wages = data.OccupationDetail?.Wages;
    const annual =
      wages?.StateWagesList?.find((w) => w.RateType === "Annual") ??
      wages?.NationalWagesList?.find((w) => w.RateType === "Annual");
    const median = Number(annual?.Median);
    if (!Number.isFinite(median) || median <= 0) return;

    const divergence = computeDivergence(ourMidpoint, median);
    const flagged = divergence > DIVERGENCE_THRESHOLD;
    await db.crossCheck.upsert({
      where: { reportRequestId },
      create: {
        reportRequestId,
        source: "careeronestop",
        midpoint: median,
        divergencePct: Math.round(divergence * 1000) / 1000,
        flagged,
      },
      update: {},
    });
    if (flagged) {
      // Quality flag, not a blocker.
      console.warn(
        `[crosscheck] FLAGGED report request ${reportRequestId}: ` +
          `our midpoint vs CareerOneStop median diverges ${(divergence * 100).toFixed(1)}%`,
      );
    }
  } catch (err) {
    console.warn("[crosscheck] best-effort check failed:", err);
  }
}
