import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { allJurisdictionSlugs, slugToJurisdiction } from "@/lib/slugs";
import { DISCLAIMER, RULES_NOTICE } from "@/lib/legal";
import { effectiveLabel } from "@/lib/compliance/unverified";

/**
 * State pages: content and product render from the same
 * versioned ComplianceRule rows — one source of truth.
 */

export function generateStaticParams() {
  return allJurisdictionSlugs().map((state) => ({ state }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string }>;
}) {
  const { state } = await params;
  const code = slugToJurisdiction(state);
  if (!code) return {};
  const rule = await db.complianceRule.findFirst({
    where: { jurisdiction: code },
    orderBy: { version: "desc" },
  });
  if (!rule) return {};
  const year = new Date().getFullYear();
  return {
    title: `Pay transparency in ${rule.jurisdictionName}: what to post in ${year}`,
    description: `Does ${rule.jurisdictionName} require a salary range in job postings? Thresholds, benefits disclosure, penalties, effective dates, and the primary source.`,
  };
}

function mdBullets(md: string): string[] {
  return md
    .split("\n")
    .map((l) => l.replace(/^-\s*/, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[(.+?)\]\((.+?)\)/g, "$1").trim())
    .filter(Boolean);
}

export default async function StatePage({
  params,
}: {
  params: Promise<{ state: string }>;
}) {
  const { state } = await params;
  const code = slugToJurisdiction(state);
  if (!code) notFound();

  const rule = await db.complianceRule.findFirst({
    where: { jurisdiction: code },
    orderBy: { version: "desc" },
  });
  if (!rule) notFound();

  const upcoming = rule.effectiveDate > new Date();
  const year = new Date().getFullYear();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <p className="text-xs text-slate-400">
        <Link href="/pay-transparency" className="underline">Pay-transparency laws</Link> / {rule.jurisdictionName}
      </p>
      <h1 className="mt-2 text-3xl font-bold">
        Pay transparency in {rule.jurisdictionName}: what to post in {year}
      </h1>

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <span
          className={`rounded-full px-3 py-1 font-medium ${
            rule.requiresRange ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"
          }`}
        >
          {rule.requiresRange
            ? "Salary range REQUIRED in job postings"
            : "No posting mandate — disclosure duties apply"}
        </span>
        {rule.benefitsDisclosure ? (
          <span className="rounded-full bg-orange-100 px-3 py-1 font-medium text-orange-700">
            Benefits disclosure required
          </span>
        ) : null}
        {rule.remoteReach ? (
          <span className="rounded-full bg-blue-100 px-3 py-1 font-medium text-blue-700">
            Can reach remote-eligible postings
          </span>
        ) : null}
      </div>

      {upcoming ? (
        <div className="mt-4 rounded-md border border-blue-300 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          This rule takes effect {rule.effectiveDate.toISOString().slice(0, 10)}.
        </div>
      ) : null}

      <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-4">
          <dt className="text-xs font-semibold uppercase text-slate-400">Effective date</dt>
          <dd className="mt-1">{effectiveLabel(rule)}</dd>
        </div>
        <div className="rounded-lg border border-slate-200 p-4">
          <dt className="text-xs font-semibold uppercase text-slate-400">Who&apos;s covered</dt>
          <dd className="mt-1">
            {rule.employerSizeThreshold != null
              ? rule.employerSizeThreshold <= 1
                ? "All employers"
                : `Employers with ${rule.employerSizeThreshold}+ employees`
              : "Threshold pending confirmation"}
          </dd>
          {rule.thresholdNote ? <dd className="mt-1 text-xs text-slate-500">{rule.thresholdNote}</dd> : null}
        </div>
      </dl>

      <h2 className="mt-8 text-xl font-semibold">What the law requires</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-700">
        {mdBullets(rule.summaryMd).map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>

      {rule.goodFaithStandard ? (
        <>
          <h2 className="mt-8 text-xl font-semibold">The good-faith standard</h2>
          <p className="mt-2 text-slate-700">{rule.goodFaithStandard}</p>
        </>
      ) : null}

      <h2 className="mt-8 text-xl font-semibold">Penalties</h2>
      <p className="mt-2 text-slate-700">{rule.penaltiesMd.replace(/\*\*(.+?)\*\*/g, "$1")}</p>

      <p className="mt-6 text-sm">
        <a
          href={rule.primarySourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-[#0f4c81] underline"
        >
          Read the primary source →
        </a>
      </p>

      <div className="mt-10 rounded-xl border-2 border-[#0f4c81] bg-blue-50 p-6">
        <h2 className="text-lg font-semibold">
          Posting in {rule.jurisdictionName}? Get a documented range.
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          FairRange turns a job title + location + level into a documented salary
          range anchored in BLS wage data, with this compliance checklist on the PDF.
        </p>
        <div className="mt-4 flex gap-3">
          <Link
            href="/new"
            className="rounded-md bg-[#0f4c81] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d3f6b]"
          >
            Get my range
          </Link>
          <Link
            href="/checker"
            className="rounded-md border border-[#0f4c81] px-5 py-2.5 text-sm font-semibold text-[#0f4c81] hover:bg-blue-100"
          >
            Check a posting free
          </Link>
        </div>
      </div>

      <p className="mt-8 text-xs text-slate-400">
        Rule version {rule.version} · content as of {rule.reviewedAt.toISOString().slice(0, 10)}. {RULES_NOTICE} {DISCLAIMER}
      </p>
    </div>
  );
}
