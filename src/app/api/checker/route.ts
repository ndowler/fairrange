import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { checkPosting } from "@/lib/compliance/checker";
import { getLatestRules } from "@/lib/compliance/resolve";
import { CHECKER_DISCLAIMER } from "@/lib/legal";

const Body = z.object({
  email: z.string().email(),
  jurisdiction: z.string().min(2).max(4),
  postingText: z.string().min(30).max(20000),
});

/** Free posting checker. Checklist only; no wage data. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide your email, a state, and the posting text (30+ characters)." },
      { status: 400 },
    );
  }
  const b = parsed.data;

  const { effective } = await getLatestRules();
  const rule = effective.get(b.jurisdiction.toUpperCase());
  if (!rule) {
    return NextResponse.json(
      {
        error:
          "That jurisdiction has no pay-transparency posting rule tracked by FairRange. " +
          "Pick one of the covered jurisdictions.",
      },
      { status: 422 },
    );
  }

  await db.checkerLead.create({
    data: { email: b.email.toLowerCase(), jurisdiction: rule.jurisdiction },
  });

  const items = checkPosting(b.postingText, rule);
  return NextResponse.json({
    jurisdiction: {
      code: rule.jurisdiction,
      name: rule.jurisdictionName,
      requiresRange: rule.requiresRange,
      summaryMd: rule.summaryMd,
      primarySourceUrl: rule.primarySourceUrl,
      version: rule.version,
      reviewedAt: rule.reviewedAt.toISOString().slice(0, 10),
    },
    items,
    disclaimer: CHECKER_DISCLAIMER,
  });
}
