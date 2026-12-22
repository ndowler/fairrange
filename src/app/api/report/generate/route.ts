import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, isSubscriber } from "@/lib/auth/session";
import { generateReport } from "@/lib/report/generate";
import { AdjustmentError } from "@/lib/wage/band";
import { RangeError } from "@/lib/report/compute";

const Body = z.object({
  requestId: z.string(),
  adjustments: z
    .object({
      minOverride: z.number().positive().optional(),
      maxOverride: z.number().positive().optional(),
    })
    .optional(),
});

/** Subscriber path: generate immediately, no checkout. */
export async function POST(req: Request) {
  const user = await currentUser();
  if (!isSubscriber(user)) {
    return NextResponse.json(
      { error: "Subscription required — one-off buyers get their report through checkout." },
      { status: 403 },
    );
  }

  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const request = await db.reportRequest.findUnique({ where: { id: parsed.data.requestId } });
  if (!request || request.userId !== user!.id) {
    return NextResponse.json({ error: "Request not found." }, { status: 404 });
  }

  const existing = await db.report.findUnique({ where: { reportRequestId: request.id } });
  if (existing) return NextResponse.json({ reportId: existing.id }); // immutable — no regen

  if (parsed.data.adjustments) {
    const a = parsed.data.adjustments;
    await db.reportRequest.update({
      where: { id: request.id },
      data: {
        adjustmentsJson:
          a.minOverride || a.maxOverride ? JSON.stringify(a) : null,
      },
    });
  }

  try {
    const report = await generateReport(request.id);
    return NextResponse.json({ reportId: report.id });
  } catch (err) {
    if (err instanceof AdjustmentError || err instanceof RangeError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    throw err;
  }
}
