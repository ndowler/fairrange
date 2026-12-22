import Stripe from "stripe";
import { appUrl, integrations } from "@/lib/env";

export const REPORT_PRICE_CENTS = 1900;
export const PLAN_PRICES: Record<string, { label: string; monthly: number }> = {
  pro: { label: "Pro", monthly: 29 },
  consultant: { label: "Consultant", monthly: 59 },
};
/** Fair-use soft cap: alert, never block. */
export const SOFT_CAP_REPORTS_PER_MONTH = 100;

let stripeClient: Stripe | null = null;
export function stripe(): Stripe {
  if (!stripeClient) stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY!);
  return stripeClient;
}

/**
 * $19 single-report checkout. Returns a URL:
 * Stripe Checkout when configured, otherwise the simulated dev checkout page
 * so the full flow is demoable locally.
 */
export async function createReportCheckout(
  requestId: string,
  email: string,
): Promise<string> {
  if (!integrations.stripe) {
    return `${appUrl()}/dev/checkout?type=report&request=${requestId}&email=${encodeURIComponent(email)}`;
  }
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: email,
    line_items: process.env.STRIPE_PRICE_REPORT
      ? [{ price: process.env.STRIPE_PRICE_REPORT, quantity: 1 }]
      : [
          {
            price_data: {
              currency: "usd",
              unit_amount: REPORT_PRICE_CENTS,
              product_data: { name: "FairRange salary range report" },
            },
            quantity: 1,
          },
        ],
    metadata: { type: "report", requestId, email },
    success_url: `${appUrl()}/purchase/success?request=${requestId}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl()}/new?canceled=1`,
  });
  return session.url!;
}

/** Subscription checkout ($29 Pro / $59 Consultant). */
export async function createSubscriptionCheckout(
  plan: "pro" | "consultant",
  email: string,
  stripeCustomerId?: string | null,
): Promise<string> {
  if (!integrations.stripe) {
    return `${appUrl()}/dev/checkout?type=subscription&plan=${plan}&email=${encodeURIComponent(email)}`;
  }
  const priceId =
    plan === "pro" ? process.env.STRIPE_PRICE_PRO : process.env.STRIPE_PRICE_CONSULTANT;
  const session = await stripe().checkout.sessions.create({
    mode: "subscription",
    ...(stripeCustomerId ? { customer: stripeCustomerId } : { customer_email: email }),
    line_items: priceId
      ? [{ price: priceId, quantity: 1 }]
      : [
          {
            price_data: {
              currency: "usd",
              unit_amount: PLAN_PRICES[plan].monthly * 100,
              recurring: { interval: "month" },
              product_data: { name: `FairRange ${PLAN_PRICES[plan].label}` },
            },
            quantity: 1,
          },
        ],
    metadata: { type: "subscription", plan, email },
    success_url: `${appUrl()}/dashboard?subscribed=1`,
    cancel_url: `${appUrl()}/pricing?canceled=1`,
  });
  return session.url!;
}

/** Stripe Customer Portal (subscribers manage billing there — no custom UI). */
export async function createPortalUrl(stripeCustomerId: string): Promise<string> {
  const session = await stripe().billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${appUrl()}/dashboard`,
  });
  return session.url;
}
