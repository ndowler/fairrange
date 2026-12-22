import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth/session";
import { verifyToken } from "@/lib/auth/tokens";
import { parseSnapshot } from "@/lib/report/generate";
import { DISCLAIMER, FIXTURE_NOTICE, RULES_NOTICE } from "@/lib/legal";

export const metadata = { title: "Salary range report" };

const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

function mdToText(s: string): string {
  return s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/\[(.+?)\]\((.+?)\)/g, "$1");
}

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { id } = await params;
  const { t } = await searchParams;

  const report = await db.report.findUnique({
    where: { id },
    include: { reportRequest: true },
  });
  if (!report) notFound();

  const tokenOk = t ? verifyToken(t) === `report:${report.id}` : false;
  const user = await currentUser();
  const ownerOk = Boolean(user && report.reportRequest.userId === user.id);
  if (!tokenOk && !ownerOk) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-xl font-bold">This report link has expired or is invalid</h1>
        <p className="mt-2 text-sm text-slate-500">
          Purchase links work for 30 days. Subscribers can open reports from their{" "}
          <Link href="/dashboard" className="underline">dashboard</Link>.
        </p>
      </div>
    );
  }

  const s = parseSnapshot(report);
  const hourly = s.employmentType === "hourly";
  const pdfHref = `/api/report/${report.id}/pdf${t ? `?t=${encodeURIComponent(t)}` : ""}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Salary range report</h1>
          <p className="text-sm text-slate-500">
            {s.titleInput} · {s.locationInput} · {s.level} level
            {s.clientLabel ? ` · ${s.clientLabel}` : ""}
          </p>
        </div>
        <a href={pdfHref} className="rounded-md bg-[#0f4c81] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0d3f6b]">
          Download PDF
        </a>
      </div>

      {s.dataSource === "fixture" ? (
        <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-800">
          {FIXTURE_NOTICE}
        </div>
      ) : null}

      <div className="mt-6 rounded-xl border-2 border-[#0f4c81] bg-blue-50 p-6 text-center">
        <div className="text-3xl font-bold text-[#0f4c81]">
          {hourly
            ? `$${s.display.hourlyMin.toFixed(2)} – $${s.display.hourlyMax.toFixed(2)} / hour`
            : `${money(s.display.min)} – ${money(s.display.max)} / year`}
        </div>
        <div className="mt-1 text-sm text-slate-600">
          {hourly
            ? `Annual equivalent (2,080 hrs): ${money(s.display.min)} – ${money(s.display.max)}`
            : `Hourly equivalent (2,080 hrs): $${s.display.hourlyMin.toFixed(2)} – $${s.display.hourlyMax.toFixed(2)}`}
        </div>
        <div className="mt-2 text-xs text-slate-500">
          Anchored at the {s.band.lowPercentile}th–{s.band.highPercentile}th percentile ·{" "}
          unrounded band {money(s.band.min)} – {money(s.band.max)}
        </div>
      </div>

      <Section title="Occupation match & confirmation trail">
        <Row k="Matched occupation" v={`${s.socTitle} (SOC ${s.socCode})`} />
        <Row
          k="Confirmation"
          v={
            s.socConfirmedByUser
              ? `Explicitly confirmed by the requester (confidence ${(s.socConfidence * 100).toFixed(0)}%).`
              : `Default-confirmed high-confidence match (${(s.socConfidence * 100).toFixed(0)}%), shown before generation.`
          }
        />
      </Section>

      <Section title="Data source, geography & vintage">
        <Row k="Data series" v={s.vintage} />
        <Row k="Geography used" v={`${s.areaLabel} (${s.areaTypeUsed} level)`} />
        <Row k="Why this geography" v={s.fallbackReason} />
        {s.seriesIds.length > 0 ? <Row k="BLS series IDs" v={s.seriesIds.join(", ")} /> : null}
        <Row
          k="Published percentiles"
          v={`10th ${money(s.percentiles.p10)} · 25th ${money(s.percentiles.p25)} · 50th ${money(s.percentiles.p50)} · 75th ${money(s.percentiles.p75)} · 90th ${money(s.percentiles.p90)}`}
        />
      </Section>

      <Section title="Methodology">
        <p className="text-sm text-slate-700">{s.methodology}</p>
      </Section>

      {s.band.notes.length > 0 ? (
        <Section title="Adjustments & caveats (audit trail)">
          <ul className="space-y-2">
            {s.band.notes.map((n, i) => (
              <li key={i} className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {n}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {s.crossCheck ? (
        <Section title="Independent cross-check">
          <p className={`text-sm ${s.crossCheck.flagged ? "text-amber-700" : "text-slate-700"}`}>
            CareerOneStop (US DOL) median: {money(s.crossCheck.midpoint)} —{" "}
            {(s.crossCheck.divergencePct * 100).toFixed(1)}% divergence from this report&apos;s midpoint.
            {s.crossCheck.flagged ? " Exceeds the 20% threshold; flagged for review." : " Within the 20% quality threshold."}
          </p>
        </Section>
      ) : null}

      <Section title="Pay-transparency compliance summary">
        <p className="mb-3 text-xs text-slate-500">
          Most-restrictive-first. Work location: {s.locationInput}
          {s.remoteJurisdictions.length > 0
            ? `; remote-eligible, adding ${s.remoteJurisdictions.join(", ")}`
            : ""}
          .
        </p>
        <div className="space-y-4">
          {s.compliance.map((c) => (
            <div key={c.jurisdiction} className="rounded-lg border border-slate-200 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold">{c.jurisdictionName}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    c.requiresRange ? "bg-red-100 text-red-700" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {c.requiresRange ? "Range required in posting" : "Disclosure duties"}
                </span>
                {c.benefitsDisclosure ? (
                  <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-700">
                    Benefits disclosure
                  </span>
                ) : null}
                <span className="text-xs text-slate-400">
                  rule v{c.version} · effective {c.effectiveDate} · as of {c.reviewedAt}
                </span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
                {c.summaryMd.split("\n").map((line, i) => (
                  <li key={i}>{mdToText(line.replace(/^-\s*/, ""))}</li>
                ))}
              </ul>
              {c.goodFaithStandard ? (
                <p className="mt-2 text-xs text-slate-600">
                  <span className="font-medium">Good-faith standard:</span> {c.goodFaithStandard}
                </p>
              ) : null}
              <p className="mt-1 text-xs text-slate-600">
                <span className="font-medium">Penalties:</span> {mdToText(c.penaltiesMd)}
              </p>
              <a
                href={c.primarySourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1 inline-block text-xs text-[#0f4c81] underline"
              >
                Primary source
              </a>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Document integrity">
        <p className="text-xs text-slate-500">
          Report ID {report.id} · generated {s.generatedAt.slice(0, 19).replace("T", " ")} UTC ·
          immutable once generated (regeneration creates a new ID) · SHA-256{" "}
          <span className="font-mono">{report.immutableHash.slice(0, 16)}…</span>
        </p>
      </Section>

      <p className="mt-10 border-t border-slate-200 pt-4 text-xs text-slate-400">{DISCLAIMER} {RULES_NOTICE}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold text-[#0f4c81]">{title}</h2>
      {children}
    </section>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-4 border-b border-slate-100 py-1.5 text-sm last:border-0">
      <div className="w-44 shrink-0 font-medium text-slate-500">{k}</div>
      <div>{v}</div>
    </div>
  );
}
