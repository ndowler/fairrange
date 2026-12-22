import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { buildSeriesIds } from "@/lib/bls/series";
import { effectiveLabel } from "@/lib/compliance/unverified";
import { runCrossCheck } from "@/lib/crosscheck/careeronestop";
import { SOFT_CAP_REPORTS_PER_MONTH } from "@/lib/payments/stripe";
import type { Adjustments, Level } from "@/lib/wage/types";
import { computeRange } from "./compute";
import { buildMethodology, METHODOLOGY_VERSION } from "./methodology";
import type { Report, User } from "@prisma/client";

/** Everything the report page + PDF render from — frozen at generation time. */
export interface ReportSnapshot {
  titleInput: string;
  socCode: string;
  socTitle: string;
  socConfidence: number;
  socConfirmedByUser: boolean;
  locationInput: string;
  areaTypeUsed: string;
  areaLabel: string;
  areaCode: string;
  vintage: string;
  dataSource: string;
  seriesIds: string[];
  fallbackReason: string;
  level: Level;
  employmentType: string;
  remoteEligible: boolean;
  percentiles: { p10: number; p25: number; p50: number; p75: number; p90: number };
  band: {
    min: number;
    max: number;
    lowPercentile: number;
    highPercentile: number;
    midpoint: number;
    notes: string[];
    adjusted: boolean;
  };
  display: { min: number; max: number; hourlyMin: number; hourlyMax: number };
  methodology: string;
  compliance: Array<{
    jurisdiction: string;
    jurisdictionName: string;
    version: number;
    effectiveDate: string;
    reviewedAt: string;
    requiresRange: boolean;
    employerSizeThreshold: number | null;
    thresholdNote: string | null;
    benefitsDisclosure: boolean;
    benefitsNote: string | null;
    remoteReach: boolean;
    goodFaithStandard: string | null;
    summaryMd: string;
    penaltiesMd: string;
    primarySourceUrl: string;
  }>;
  workJurisdictions: string[];
  remoteJurisdictions: string[];
  crossCheck: { midpoint: number; divergencePct: number; flagged: boolean } | null;
  clientLabel: string | null;
  generatedAt: string;
}

/**
 * Generate the immutable report for a request. Idempotent: a
 * request has at most one report; regeneration happens by creating a NEW
 * request (new report ID), never by mutating this one.
 */
export async function generateReport(requestId: string): Promise<Report> {
  const existing = await db.report.findUnique({ where: { reportRequestId: requestId } });
  if (existing) return existing;

  const request = await db.reportRequest.findUniqueOrThrow({
    where: { id: requestId },
    include: { user: true },
  });

  const adjustments = request.adjustmentsJson
    ? (JSON.parse(request.adjustmentsJson) as Adjustments)
    : undefined;

  const computed = await computeRange({
    soc: request.socCode,
    socTitle: request.socTitle,
    locationInput: request.locationInput,
    level: request.level as Level,
    remoteEligible: request.remoteEligible,
    adjustments,
  });

  // Best-effort cross-check (quality flag, never a blocker).
  await runCrossCheck(
    request.id,
    request.socCode,
    computed.location.state,
    computed.band.midpoint,
  );
  const crossCheck = await db.crossCheck.findUnique({
    where: { reportRequestId: request.id },
  });

  const seriesIds =
    computed.cell.source === "fixture"
      ? []
      : Object.values(
          buildSeriesIds(request.socCode, computed.cell.areaType, computed.cell.areaCode),
        );

  const snapshot: ReportSnapshot = {
    titleInput: request.titleInput,
    socCode: request.socCode,
    socTitle: request.socTitle,
    socConfidence: request.socConfidence,
    socConfirmedByUser: request.socConfirmedByUser,
    locationInput: request.locationInput,
    areaTypeUsed: computed.areaTypeUsed,
    areaLabel: computed.cell.areaLabel,
    areaCode: computed.cell.areaCode,
    vintage: computed.vintage,
    dataSource: computed.cell.source,
    seriesIds,
    fallbackReason: computed.fallbackReason,
    level: request.level as Level,
    employmentType: request.employmentType,
    remoteEligible: request.remoteEligible,
    percentiles: {
      p10: computed.cell.p10!,
      p25: computed.cell.p25!,
      p50: computed.cell.p50!,
      p75: computed.cell.p75!,
      p90: computed.cell.p90!,
    },
    band: {
      min: computed.band.min,
      max: computed.band.max,
      lowPercentile: computed.band.lowPercentile,
      highPercentile: computed.band.highPercentile,
      midpoint: computed.band.midpoint,
      notes: computed.band.notes,
      adjusted: computed.band.adjusted,
    },
    display: computed.display,
    methodology: buildMethodology({
      socCode: request.socCode,
      socTitle: request.socTitle,
      level: request.level as Level,
      cell: computed.cell,
      fallbackReason: computed.fallbackReason,
      vintage: computed.vintage,
      band: computed.band,
    }),
    compliance: computed.compliance.rules.map((r) => ({
      jurisdiction: r.jurisdiction,
      jurisdictionName: r.jurisdictionName,
      version: r.version,
      effectiveDate: effectiveLabel(r),
      reviewedAt: r.reviewedAt.toISOString().slice(0, 10),
      requiresRange: r.requiresRange,
      employerSizeThreshold: r.employerSizeThreshold,
      thresholdNote: r.thresholdNote,
      benefitsDisclosure: r.benefitsDisclosure,
      benefitsNote: r.benefitsNote,
      remoteReach: r.remoteReach,
      goodFaithStandard: r.goodFaithStandard,
      summaryMd: r.summaryMd,
      penaltiesMd: r.penaltiesMd,
      primarySourceUrl: r.primarySourceUrl,
    })),
    workJurisdictions: computed.compliance.workJurisdictions,
    remoteJurisdictions: computed.compliance.remoteJurisdictions,
    crossCheck: crossCheck
      ? {
          midpoint: crossCheck.midpoint,
          divergencePct: crossCheck.divergencePct,
          flagged: crossCheck.flagged,
        }
      : null,
    clientLabel: request.clientLabel,
    generatedAt: new Date().toISOString(),
  };

  const subscriber = isActiveSubscriber(request.user);
  await checkSoftCap(request.user);

  return db.report.create({
    data: {
      reportRequestId: request.id,
      ruleVersionsJson: JSON.stringify(
        snapshot.compliance.map((c) => ({ jurisdiction: c.jurisdiction, version: c.version })),
      ),
      bandJson: JSON.stringify(snapshot),
      methodologyVersion: METHODOLOGY_VERSION,
      watermark: subscriber ? "subscriber" : "fairrange",
      brandingName: subscriber ? request.user?.brandingName ?? null : null,
      immutableHash: createHash("sha256").update(JSON.stringify(snapshot)).digest("hex"),
    },
  });
}

export function parseSnapshot(report: Report): ReportSnapshot {
  return JSON.parse(report.bandJson) as ReportSnapshot;
}

function isActiveSubscriber(user: User | null): boolean {
  return Boolean(user && user.plan !== "none" && user.status === "active");
}

/** Fair-use soft cap: logs a warning, never blocks. */
async function checkSoftCap(user: User | null): Promise<void> {
  if (!user) return;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const count = await db.report.count({
    where: {
      reportRequest: { userId: user.id },
      createdAt: { gte: monthStart },
    },
  });
  if (count >= SOFT_CAP_REPORTS_PER_MONTH) {
    console.warn(
      `[usage] Fair-use soft cap: ${user.email} generated ${count} reports this month ` +
        `(cap ${SOFT_CAP_REPORTS_PER_MONTH}). Not blocking.`,
    );
  }
}
