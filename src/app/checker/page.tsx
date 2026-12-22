import { db } from "@/lib/db";
import { CheckerForm } from "./form";

export const metadata = { title: "Free posting compliance check" };

export default async function CheckerPage() {
  const rules = await db.complianceRule.findMany({
    where: { effectiveDate: { lte: new Date() } },
    orderBy: { jurisdictionName: "asc" },
  });
  const seen = new Set<string>();
  const jurisdictions = rules
    .filter((r) => (seen.has(r.jurisdiction) ? false : (seen.add(r.jurisdiction), true)))
    .map((r) => ({ code: r.jurisdiction, name: r.jurisdictionName }));

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold">Is your job posting compliant?</h1>
      <p className="mt-1 text-sm text-slate-500">
        Paste a posting, pick the jurisdiction, get a pass/fail checklist against the
        current pay-transparency rule — free.
      </p>
      <CheckerForm jurisdictions={jurisdictions} />
    </div>
  );
}
