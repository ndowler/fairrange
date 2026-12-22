import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser, isSubscriber } from "@/lib/auth/session";
import { recordConfirmation } from "@/lib/soc/search";
import { computeRange, RangeError } from "@/lib/report/compute";
import { AdjustmentError } from "@/lib/wage/band";

const Body = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(10000).optional(),
  location: z.string().min(2).max(120),
  level: z.enum(["entry", "mid", "senior", "executive"]),
  employmentType: z.enum(["salaried", "hourly"]),
  soc: z.object({
    code: z.string().regex(/^\d{2}-\d{4}$/),
    title: z.string(),
    confidence: z.number().min(0).max(1),
    confirmedByUser: z.boolean(),
  }),
  remoteEligible: z.boolean(),
  clientLabel: z.string().max(120).optional(),
  adjustments: z
    .object({
      minOverride: z.number().positive().optional(),
      maxOverride: z.number().positive().optional(),
    })
    .optional(),
});

const round5000 = (n: number) => Math.round(n / 5000) * 5000;

/**
 * Creates the ReportRequest and returns the preview:
 * guests see a rounded/approximate range until payment; subscribers see the
 * exact band and can generate immediately.
 */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request.", detail: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const b = parsed.data;
  const user = await currentUser();
  const subscriber = isSubscriber(user);

  // Confirm gate: the request records how the SOC was confirmed,
  // and explicit confirmations feed the learned title cache.
  if (b.soc.confirmedByUser) {
    await recordConfirmation(b.title, b.soc.code, b.soc.title);
  }

  let computed;
  try {
    computed = await computeRange({
      soc: b.soc.code,
      socTitle: b.soc.title,
      locationInput: b.location,
      level: b.level,
      remoteEligible: b.remoteEligible,
      adjustments: subscriber ? b.adjustments : undefined, // adjustments are a subscriber feature
    });
  } catch (err) {
    if (err instanceof RangeError) {
      return NextResponse.json({ error: err.message, code: err.code }, { status: 422 });
    }
    if (err instanceof AdjustmentError) {
      return NextResponse.json({ error: err.message, code: "bad-adjustment" }, { status: 422 });
    }
    throw err;
  }

  const request = await db.reportRequest.create({
    data: {
      userId: user?.id ?? null,
      titleInput: b.title,
      descriptionInput: b.description ?? null,
      socCode: b.soc.code,
      socTitle: b.soc.title,
      socConfidence: b.soc.confidence,
      socConfirmedByUser: b.soc.confirmedByUser,
      locationInput: b.location,
      areaType: computed.areaTypeUsed,
      areaCode: computed.cell.areaCode,
      areaLabel: computed.cell.areaLabel,
      fallbackReason: computed.fallbackReason,
      level: b.level,
      employmentType: b.employmentType,
      remoteEligible: b.remoteEligible,
      adjustmentsJson:
        subscriber && b.adjustments && (b.adjustments.minOverride || b.adjustments.maxOverride)
          ? JSON.stringify(b.adjustments)
          : null,
      clientLabel: subscriber ? b.clientLabel ?? null : null,
    },
  });

  const exact = {
    min: computed.display.min,
    max: computed.display.max,
    hourlyMin: computed.display.hourlyMin,
    hourlyMax: computed.display.hourlyMax,
    rawMin: computed.band.min,
    rawMax: computed.band.max,
    percentiles: {
      p10: computed.cell.p10,
      p25: computed.cell.p25,
      p50: computed.cell.p50,
      p75: computed.cell.p75,
      p90: computed.cell.p90,
    },
  };

  return NextResponse.json({
    requestId: request.id,
    subscriber,
    soc: b.soc,
    level: b.level,
    employmentType: b.employmentType,
    geography: {
      label: computed.cell.areaLabel,
      level: computed.areaTypeUsed,
      reason: computed.fallbackReason,
    },
    vintage: computed.vintage,
    demoData: computed.cell.source === "fixture",
    band: subscriber
      ? { kind: "exact" as const, ...exact }
      : {
          kind: "approx" as const,
          approxMin: round5000(computed.band.min),
          approxMax: round5000(computed.band.max),
          lowPercentile: computed.band.lowPercentile,
          highPercentile: computed.band.highPercentile,
        },
    notes: computed.band.notes,
    compliance: {
      jurisdictions: computed.compliance.rules.map((r) => ({
        code: r.jurisdiction,
        name: r.jurisdictionName,
        requiresRange: r.requiresRange,
        benefitsDisclosure: r.benefitsDisclosure,
        threshold: r.employerSizeThreshold,
        viaRemote: computed.compliance.remoteJurisdictions.includes(r.jurisdiction),
      })),
      upcomingSoon: computed.compliance.upcomingSoon.map((r) => ({
        name: r.jurisdictionName,
        effectiveDate: r.effectiveDate.toISOString().slice(0, 10),
      })),
    },
  });
}
