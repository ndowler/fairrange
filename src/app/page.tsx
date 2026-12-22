import Link from "next/link";
import { db } from "@/lib/db";
import { jurisdictionSlug } from "@/lib/slugs";

function IconCheck({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

function IconShield({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6l7-3z" />
      <path d="M9.5 12l2 2 3.5-4" />
    </svg>
  );
}

function IconScale({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 4v16M6 7h12M12 20h0M8 20h8" />
      <path d="M6 7l-2.5 6a2.5 2.5 0 005 0L6 7zM18 7l-2.5 6a2.5 2.5 0 005 0L18 7z" />
    </svg>
  );
}

function IconDocument({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 3h7l4 4v14H7a1 1 0 01-1-1V4a1 1 0 011-1z" />
      <path d="M14 3v4h4M10 12h5M10 16h5" />
    </svg>
  );
}

const BAND = {
  role: "Registered Nurse · Spokane, WA · Senior",
  soc: "SOC 29-1141",
  low: 61400,
  high: 109300,
  rangeLow: 78200,
  rangeHigh: 94700,
  ticks: [
    { label: "10th", value: 61400 },
    { label: "25th", value: 71800 },
    { label: "Median", value: 84100 },
    { label: "75th", value: 96900 },
    { label: "90th", value: 109300 },
  ],
};

function fmt(n: number) {
  return `$${(n / 1000).toFixed(0)}K`;
}

function SampleReportCard() {
  const span = BAND.high - BAND.low;
  const left = ((BAND.rangeLow - BAND.low) / span) * 100;
  const width = ((BAND.rangeHigh - BAND.rangeLow) / span) * 100;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/60">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Sample report (made-up numbers)
          </p>
          <p className="mt-1 font-semibold">{BAND.role}</p>
        </div>
        <span className="rounded-full bg-brand-faint px-2.5 py-1 font-mono text-xs text-brand">
          {BAND.soc}
        </span>
      </div>

      <p className="mt-6 text-sm text-slate-600">Recommended posting range</p>
      <p className="font-mono text-2xl font-bold tracking-tight text-brand">
        ${BAND.rangeLow.toLocaleString()} – ${BAND.rangeHigh.toLocaleString()}
      </p>

      <div className="mt-5" aria-hidden="true">
        <div className="relative h-3 rounded-full bg-slate-100">
          <div
            className="absolute h-3 rounded-full bg-brand"
            style={{ left: `${left}%`, width: `${width}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between font-mono text-[11px] text-slate-500">
          {BAND.ticks.map((t) => (
            <span key={t.label} className="text-center">
              {fmt(t.value)}
              <span className="block text-[10px] text-slate-400">{t.label}</span>
            </span>
          ))}
        </div>
      </div>
      <p className="sr-only">
        Illustrative percentile band from the 10th to the 90th percentile with a
        recommended posting range positioned for a senior-level role.
      </p>

      <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <p className="flex items-center gap-2">
          <IconCheck className="h-4 w-4 shrink-0 text-brand" />
          BLS OEWS wage percentiles, data vintage shown
        </p>
        <p className="flex items-center gap-2">
          <IconCheck className="h-4 w-4 shrink-0 text-brand" />
          Washington pay-transparency checklist included
        </p>
        <p className="flex items-center gap-2">
          <IconCheck className="h-4 w-4 shrink-0 text-brand" />
          Dated PDF with full methodology — file it
        </p>
      </div>
    </div>
  );
}

const PERSONAS = [
  {
    title: "Fractional HR consultants & staffing firms",
    body:
      "One subscription across every client, with your business name on every PDF.",
    bullets: ["Your business name on PDFs", "Client labels on reports", "Unlimited reports"],
  },
  {
    title: "The HR department of one",
    body:
      "You run people ops for a 20–200 person company in a disclosure state. You need a pay range and a record of how it was set.",
    bullets: ["Documented range", "State compliance checklist", "No account needed for one report"],
  },
  {
    title: "Recruiters posting multi-state",
    body:
      "Illinois wants benefits language; Washington wants a range and more. See a draft summary of the disclosure rules for each posting's jurisdiction.",
    bullets: ["All 16 jurisdictions tracked", "Per-state posting checklists", "Dated, versioned summaries"],
  },
];

const TIERS = [
  {
    name: "Single report",
    price: "$19",
    period: "one-time",
    blurb: "One role, one location. No account needed.",
    features: [
      "Full percentile band + recommended range",
      "State pay-transparency checklist",
      "Dated methodology PDF",
    ],
    href: "/new",
    cta: "Get a report",
  },
  {
    name: "Pro",
    price: "$29",
    period: "/month",
    blurb: "For repeat postings.",
    features: ["Unlimited reports", "Report history + search", "CSV export"],
    href: "/pricing",
    cta: "See plan",
  },
  {
    name: "Consultant",
    price: "$59",
    period: "/month",
    blurb: "For people posting on behalf of clients.",
    features: ["Unlimited reports", "Your business name on PDFs", "Client labels"],
    href: "/pricing",
    cta: "See plan",
  },
];

const FAQS = [
  {
    q: "Our recruiter already sets our ranges.",
    a: "FairRange adds a written record next to that number: the percentile anchors, the methodology, and the state's disclosure checklist.",
  },
  {
    q: "Doesn't BLS data lag the market?",
    a: "Yes. OEWS updates annually, and every report shows the data vintage. FairRange does not claim to show real-time market pay.",
  },
  {
    q: "Is this legal advice?",
    a: "No. FairRange provides government statistical data and general regulatory information with a clear disclaimer on every report. State summaries are unreviewed drafts with primary-source links — for compliance decisions, consult counsel.",
  },
];

export default async function LandingPage() {
  const rules = await db.complianceRule.findMany({
    where: { effectiveDate: { lte: new Date() } },
    orderBy: { jurisdictionName: "asc" },
  });
  const seen = new Set<string>();
  const jurisdictions = rules.filter((r) => {
    if (seen.has(r.jurisdiction)) return false;
    seen.add(r.jurisdiction);
    return true;
  });

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-slate-100 bg-gradient-to-b from-brand-faint to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white px-3 py-1 text-xs font-semibold text-brand">
              <IconScale className="h-4 w-4" />
              16 pay-disclosure jurisdictions tracked
            </p>
            <h1 className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem]">
              A salary range, <span className="text-brand">documented.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Type a job title, location, and experience level. FairRange returns a
              documented salary range anchored in US government wage data, the
              pay-transparency checklist for your state, and a dated PDF you can
              file.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/new"
                className="rounded-lg bg-brand px-6 py-3 font-semibold text-white shadow-sm transition-colors hover:bg-brand-dark"
              >
                Get my range — $19
              </Link>
              <Link
                href="/checker"
                className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 transition-colors hover:border-brand hover:text-brand"
              >
                Check a posting free
              </Link>
            </div>
            <p className="mt-4 text-sm text-slate-500">
              No account needed for a single report · Plans from $29/mo
            </p>
          </div>
          <SampleReportCard />
        </div>

        {/* Trust bar */}
        <div className="border-t border-slate-200/70 bg-white/60">
          <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-6 text-sm text-slate-600 sm:grid-cols-4">
            <p className="flex items-center gap-2">
              <IconShield className="h-5 w-5 shrink-0 text-brand" />
              BLS OEWS percentiles
            </p>
            <p className="flex items-center gap-2">
              <IconDocument className="h-5 w-5 shrink-0 text-brand" />
              Methodology on every PDF
            </p>
            <p className="flex items-center gap-2">
              <IconScale className="h-5 w-5 shrink-0 text-brand" />
              16 jurisdictions tracked
            </p>
            <p className="flex items-center gap-2">
              <IconCheck className="h-5 w-5 shrink-0 text-brand" />
              O*NET occupation matching
            </p>
          </div>
        </div>
      </section>

      {/* Three jobs */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center font-display text-3xl font-bold">
          Three jobs. One report.
        </h2>
        <div className="mt-12 grid gap-8 sm:grid-cols-3">
          {[
            {
              icon: <IconShield className="h-7 w-7" />,
              title: "“Show me where the number comes from”",
              body:
                "Percentile-anchored, methodology shown, data source labeled.",
            },
            {
              icon: <IconScale className="h-7 w-7" />,
              title: "“What does each state ask for?”",
              body:
                "A draft disclosure checklist for each tracked jurisdiction. Benefits language in Illinois is not the same as Washington's.",
            },
            {
              icon: <IconDocument className="h-7 w-7" />,
              title: "“Give me a record”",
              body:
                "A dated PDF showing how the range was set.",
            },
          ].map((j) => (
            <div key={j.title} className="rounded-2xl border border-slate-200 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-faint text-brand">
                {j.icon}
              </div>
              <h3 className="mt-4 font-semibold leading-snug">{j.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{j.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="text-center font-display text-3xl font-bold">How it works</h2>
          <div className="mt-12 grid gap-8 sm:grid-cols-3">
            {[
              {
                step: "1",
                title: "Describe the role",
                body:
                  "Job title, city or state, experience level. Paste the job description if you have one — it sharpens the occupation match.",
              },
              {
                step: "2",
                title: "Confirm the occupation",
                body:
                  "We match your title to the official SOC occupation and show you why — you confirm or change it. No silently wrong answers.",
              },
              {
                step: "3",
                title: "File the PDF",
                body:
                  "Range, percentile band, methodology, data vintage, and your state's pay-transparency checklist.",
              },
            ].map((s) => (
              <div key={s.step} className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-bold text-white">
                  {s.step}
                </div>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Personas */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center font-display text-3xl font-bold">
          Built for the people who set ranges
        </h2>
        <div className="mt-12 grid gap-8 lg:grid-cols-3">
          {PERSONAS.map((p) => (
            <div
              key={p.title}
              className="flex flex-col rounded-2xl border border-slate-200 p-6 transition-shadow hover:shadow-md"
            >
              <h3 className="font-display text-xl font-semibold text-brand">{p.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{p.body}</p>
              <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-700">
                {p.bullets.map((b) => (
                  <li key={b} className="flex items-center gap-2">
                    <IconCheck className="h-4 w-4 shrink-0 text-brand" />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center font-display text-3xl font-bold">
          Placeholder pricing
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
          Example prices for the simulated checkout. Nothing is for sale.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TIERS.map((t) => (
            <div
              key={t.name}
              className="flex flex-col rounded-2xl border border-slate-200 p-6"
            >
              <h3 className="font-semibold">{t.name}</h3>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold">{t.price}</span>
                <span className="text-sm text-slate-500">{t.period}</span>
              </div>
              <p className="mt-2 text-sm text-slate-600">{t.blurb}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-600">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <IconCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={t.href}
                className="mt-6 block rounded-lg border border-brand px-4 py-2.5 text-center text-sm font-semibold text-brand transition-colors hover:bg-brand-faint"
              >
                {t.cta}
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-slate-500">
          <Link href="/pricing" className="font-medium text-brand underline underline-offset-2">
            Full pricing details →
          </Link>
        </p>
      </section>

      {/* FAQ */}
      <section className="bg-surface">
        <div className="mx-auto max-w-3xl px-4 py-20">
          <h2 className="text-center font-display text-3xl font-bold">
            The questions everyone asks
          </h2>
          <div className="mt-10 space-y-3">
            {FAQS.map((f) => (
              <details
                key={f.q}
                className="group rounded-xl border border-slate-200 bg-white px-5 py-4 open:shadow-sm"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-slate-800 [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <svg
                    className="h-5 w-5 shrink-0 text-brand transition-transform duration-200 group-open:rotate-180"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Jurisdictions */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <h2 className="text-center font-display text-3xl font-bold">
          Pay-transparency laws we track
        </h2>
        <p className="mt-3 text-center text-sm text-slate-500">
          Versioned summaries with primary-source links. Drafts, not reviewed by a lawyer.
        </p>
        <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {jurisdictions.map((r) => (
            <Link
              key={r.jurisdiction}
              href={`/pay-transparency/${jurisdictionSlug(r.jurisdiction)}`}
              className="rounded-lg border border-slate-200 px-4 py-3 text-sm transition-colors hover:border-brand hover:bg-brand-faint"
            >
              <span className="font-medium">{r.jurisdictionName}</span>
              <span className="block text-xs text-slate-500">
                {r.requiresRange ? "Range required in postings" : "Disclosure duties"}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-brand">
        <div className="mx-auto max-w-4xl px-4 py-16 text-center">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Try the demo.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-blue-100">
            Go from a job title to a documented range and a dated PDF.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/new"
              className="rounded-lg bg-white px-6 py-3 font-semibold text-brand transition-colors hover:bg-blue-50"
            >
              Get my range — $19
            </Link>
            <Link
              href="/checker"
              className="rounded-lg border border-white/50 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
            >
              Check a posting free
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
