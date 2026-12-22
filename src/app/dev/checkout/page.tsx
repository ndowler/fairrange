import { notFound } from "next/navigation";
import { demoAllowed, integrations } from "@/lib/env";
import { DevCheckoutForm } from "./form";

export const metadata = { title: "Demo checkout" };

/**
 * Simulated checkout page — demo mode only. With Stripe configured this page
 * refuses to run and real Stripe Checkout is used instead.
 */
export default async function DevCheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string;
    request?: string;
    email?: string;
    plan?: string;
  }>;
}) {
  if (!demoAllowed()) notFound();
  const sp = await searchParams;
  if (integrations.stripe) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-slate-600">
        Stripe is configured — this demo checkout is disabled.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-xl border border-slate-200 p-6 shadow-sm">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-amber-600">
          Demo checkout — no real payment
        </p>
        <h1 className="text-xl font-bold">
          {sp.type === "subscription"
            ? `FairRange ${sp.plan === "consultant" ? "Consultant — $59/mo" : "Pro — $29/mo"}`
            : "FairRange report — $19.00"}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Stands in for Stripe Checkout while no STRIPE_SECRET_KEY is configured.
          Completing it runs the exact same fulfillment path as the live webhook.
        </p>
        <DevCheckoutForm
          type={sp.type === "subscription" ? "subscription" : "report"}
          requestId={sp.request ?? null}
          plan={sp.plan === "consultant" ? "consultant" : "pro"}
          initialEmail={sp.email ?? ""}
        />
      </div>
    </div>
  );
}
