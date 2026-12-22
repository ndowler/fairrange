import Link from "next/link";
import { currentUser } from "@/lib/auth/session";
import { SubscribeButton } from "./subscribe-button";

export const metadata = { title: "Pricing" };

function IconCheck({ className = "h-4 w-4" }: { className?: string }) {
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

export default async function PricingPage() {
  const user = await currentUser();

  const tiers = [
    {
      name: "Single report",
      price: "$19",
      period: "one-time",
      blurb: "One role, one location. No account needed.",
      features: [
        "One documented range report (PDF)",
        "Methodology, data source & vintage",
        "State pay-transparency checklist",
        "30-day re-download link",
      ],
    },
    {
      name: "Pro",
      price: "$29",
      period: "/month",
      plan: "pro" as const,
      blurb: "For repeat postings.",
      features: ["Unlimited reports", "Report history + search", "CSV export"],
    },
    {
      name: "Consultant",
      price: "$59",
      period: "/month",
      plan: "consultant" as const,
      blurb: "For people posting on behalf of clients.",
      features: ["Unlimited reports", "Your business name on PDFs", "Client labels on reports & history"],
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-14">
      <h1 className="text-center font-display text-3xl font-bold">Pricing</h1>
      <p className="mx-auto mt-3 max-w-xl text-center text-slate-600">
        Example prices for the simulated checkout. Nothing is for sale.
      </p>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {tiers.map((t) => (
          <div
            key={t.name}
            className="flex flex-col rounded-2xl border border-slate-200 p-6"
          >
            <h2 className="font-semibold">{t.name}</h2>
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
            <div className="mt-6">
              {t.plan ? (
                <SubscribeButton
                  plan={t.plan}
                  signedIn={Boolean(user)}
                />
              ) : (
                <Link
                  href="/new"
                  className="block rounded-md border border-brand px-4 py-2.5 text-center text-sm font-semibold text-brand transition-colors hover:bg-brand-faint"
                >
                  Get a report
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-8 text-center text-sm text-slate-600">
        Both plans unlock the same features in this demo.
      </p>
    </div>
  );
}
