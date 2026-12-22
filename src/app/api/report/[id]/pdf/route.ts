import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth/session";
import { verifyToken } from "@/lib/auth/tokens";
import { parseSnapshot } from "@/lib/report/generate";
import { renderReportPdf } from "@/lib/report/pdf";

export const runtime = "nodejs";

/**
 * PDF download. Access: the owning subscriber's session, or a signed
 * 30-day guest token (?t=) from the delivery email.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const report = await db.report.findUnique({
    where: { id },
    include: { reportRequest: true },
  });
  if (!report) return NextResponse.json({ error: "Not found." }, { status: 404 });

  const token = new URL(req.url).searchParams.get("t");
  const tokenOk = token ? verifyToken(token) === `report:${report.id}` : false;
  const user = await currentUser();
  const ownerOk = Boolean(user && report.reportRequest.userId === user.id);
  if (!tokenOk && !ownerOk) {
    return NextResponse.json({ error: "Access denied." }, { status: 403 });
  }

  const snapshot = parseSnapshot(report);
  const pdf = await renderReportPdf({
    snapshot,
    reportId: report.id,
    hash: report.immutableHash,
    watermark: report.watermark,
    brandingName: report.brandingName,
  });

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="fairrange-report-${report.id}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
