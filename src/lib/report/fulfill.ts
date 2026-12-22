import { db } from "@/lib/db";
import { appUrl, integrations } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import { signToken } from "@/lib/auth/tokens";
import { REPORT_PRICE_CENTS, stripe } from "@/lib/payments/stripe";
import { generateReport } from "./generate";

const REDOWNLOAD_TTL_MS = 30 * 24 * 3600 * 1000; // 30-day re-download link

export function reportUrl(reportId: string, ttlMs = REDOWNLOAD_TTL_MS): string {
  const token = signToken(`report:${reportId}`, ttlMs);
  return `${appUrl()}/report/${reportId}?t=${encodeURIComponent(token)}`;
}

/**
 * Report link for the checkout success page. A request ID alone proves nothing,
 * so Stripe must confirm that this checkout session paid for this request. The
 * link never outlives the original 30-day purchase window.
 */
export async function purchasedReportUrl(
  requestId: string | undefined,
  sessionId: string | undefined,
): Promise<{ status: "unproven" | "pending" } | { status: "ready"; url: string }> {
  if (!requestId || !sessionId || !integrations.stripe) return { status: "unproven" };
  try {
    const session = await stripe().checkout.sessions.retrieve(sessionId);
    if (
      session.payment_status !== "paid" ||
      session.metadata?.type !== "report" ||
      session.metadata.requestId !== requestId
    ) {
      return { status: "unproven" };
    }
  } catch (err) {
    console.warn("[stripe] could not verify checkout session:", err);
    return { status: "unproven" };
  }

  const report = await db.report.findUnique({
    where: { reportRequestId: requestId },
    include: { purchase: true },
  });
  if (!report?.purchase) return { status: "pending" };
  const ttlMs = report.purchase.redownloadExpiresAt.getTime() - Date.now();
  return ttlMs > 0 ? { status: "ready", url: reportUrl(report.id, ttlMs) } : { status: "unproven" };
}

/**
 * Fulfill a $19 report purchase (Stripe webhook or simulated dev checkout).
 * Idempotent — webhook retries and double-clicks land on the same report.
 */
export async function fulfillReportPurchase(opts: {
  requestId: string;
  email: string;
  stripePaymentId?: string;
}): Promise<{ reportId: string; url: string }> {
  const report = await generateReport(opts.requestId);

  await db.purchase.upsert({
    where: { reportId: report.id },
    create: {
      reportId: report.id,
      stripePaymentId: opts.stripePaymentId ?? null,
      amount: REPORT_PRICE_CENTS,
      guestEmail: opts.email,
      redownloadExpiresAt: new Date(Date.now() + REDOWNLOAD_TTL_MS),
    },
    update: {},
  });

  await db.reportRequest.update({
    where: { id: opts.requestId },
    data: { guestEmail: opts.email },
  });

  const url = reportUrl(report.id);
  await sendEmail({
    to: opts.email,
    subject: "Your FairRange salary range report",
    html: [
      `<p>Your salary range report is ready.</p>`,
      `<p><a href="${url}">View your report and download the PDF</a></p>`,
      `<p>This link works for 30 days. The PDF contains the full methodology, data vintage, and the compliance summary for your posting's jurisdiction(s).</p>`,
      `<p><em>Posting 3+ roles this quarter? Plans start at $29/mo — <a href="${appUrl()}/pricing">see plans</a>.</em></p>`,
      `<p style="color:#64748b;font-size:12px">FairRange provides government statistical data and general regulatory information, not legal advice.</p>`,
    ].join("\n"),
  });

  return { reportId: report.id, url };
}
