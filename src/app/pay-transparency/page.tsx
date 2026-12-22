import Link from "next/link";
import { db } from "@/lib/db";
import { jurisdictionSlug } from "@/lib/slugs";
import { rulesWithin90Days } from "@/lib/compliance/resolve";
import { effectiveLabel } from "@/lib/compliance/unverified";

export const metadata = {
  title: "Pay-transparency laws by state (2026)",
  description:
    "Which states require salary ranges in job postings, employer-size thresholds, benefits disclosure, penalties, and primary sources, with an as-of date.",
};

export default async function PayTransparencyIndex() {
  const all = await db.complianceRule.findMany({ orderBy: [{ jurisdictionName: "asc" }, { version: "desc" }] });
  const seen = new Set<string>();
  const latest = all.filter((r) => (seen.has(r.jurisdiction) ? false : (seen.add(r.jurisdiction), true)));
  const now = new Date();
  const effective = latest.filter((r) => r.effectiveDate <= now);
  const upcoming = latest.filter((r) => r.effectiveDate > now);
  const soon = rulesWithin90Days(upcoming, now);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold">Pay-transparency laws by state</h1>
      <p className="mt-2 text-slate-600">
        {effective.length} tracked jurisdictions regulate pay disclosure to job
        applicants. Every summary below links to a primary source and shows its
        as-of date. This list is not complete: Maine, Virginia and
        several cities, for example, are not covered.
      </p>

      {soon.length > 0 ? (
        <div className="mt-4 rounded-md border border-blue-300 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          Taking effect within 90 days:{" "}
          {soon.map((r) => `${r.jurisdictionName} (${r.effectiveDate.toISOString().slice(0, 10)})`).join(", ")}
        </div>
      ) : null}

      <div className="mt-8 space-y-3">
        {effective.map((r) => (
          <Link
            key={r.jurisdiction}
            href={`/pay-transparency/${jurisdictionSlug(r.jurisdiction)}`}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-3 hover:border-[#0f4c81]"
          >
            <div>
              <span className="font-semibold">{r.jurisdictionName}</span>
              <span className="ml-2 text-xs text-slate-400">
                effective {effectiveLabel(r)}
              </span>
            </div>
            <div className="flex gap-2 text-xs">
              <span
                className={`rounded-full px-2 py-0.5 ${
                  r.requiresRange ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"
                }`}
              >
                {r.requiresRange ? "Range required in postings" : "Disclosure duties"}
              </span>
              {r.benefitsDisclosure ? (
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-orange-700">
                  Benefits disclosure
                </span>
              ) : null}
            </div>
          </Link>
        ))}
      </div>

      {upcoming.length > 0 ? (
        <>
          <h2 className="mt-10 text-xl font-semibold">Queued</h2>
          <div className="mt-3 space-y-3">
            {upcoming.map((r) => (
              <div key={r.jurisdiction} className="rounded-lg border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-500">
                {r.jurisdictionName} — expected effective {r.effectiveDate.toISOString().slice(0, 10)}
              </div>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
