import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth/session";

/** CSV export of report history metadata. */
export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const reports = await db.report.findMany({
    where: { reportRequest: { userId: user.id } },
    include: { reportRequest: true },
    orderBy: { createdAt: "desc" },
  });

  const header = [
    "report_id", "created_at", "job_title", "client_label", "soc_code", "occupation",
    "location", "state_area", "level", "employment_type", "remote_eligible",
  ];
  const rows = reports.map((r) => [
    r.id,
    r.createdAt.toISOString(),
    r.reportRequest.titleInput,
    r.reportRequest.clientLabel ?? "",
    r.reportRequest.socCode,
    r.reportRequest.socTitle,
    r.reportRequest.locationInput,
    r.reportRequest.areaLabel,
    r.reportRequest.level,
    r.reportRequest.employmentType,
    r.reportRequest.remoteEligible ? "yes" : "no",
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\r\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fairrange-report-history.csv"',
    },
  });
}
