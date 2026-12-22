import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { integrations } from "@/lib/env";
import { fulfillReportPurchase } from "@/lib/report/fulfill";
import { stripe } from "@/lib/payments/stripe";
import type Stripe from "stripe";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  // An empty secret would make signatures forgeable.
  if (!integrations.stripe || !webhookSecret) {
    return NextResponse.json({ error: "Stripe not configured." }, { status: 501 });
  }

  const sig = req.headers.get("stripe-signature");
  const payload = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(
      payload,
      sig ?? "",
      webhookSecret,
    );
  } catch (err) {
    console.error("[stripe] webhook signature verification failed:", err);
    return NextResponse.json({ error: "Bad signature." }, { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object;
      if (session.payment_status === "unpaid") break; // delayed payment method, not settled yet
      const meta = session.metadata ?? {};
      if (meta.type === "report" && meta.requestId) {
        const email = session.customer_details?.email ?? meta.email;
        if (email) {
          await fulfillReportPurchase({
            requestId: meta.requestId,
            email,
            stripePaymentId:
              typeof session.payment_intent === "string" ? session.payment_intent : undefined,
          });
        }
      } else if (meta.type === "subscription" && meta.plan) {
        const email = session.customer_details?.email ?? meta.email;
        if (email) {
          await db.user.upsert({
            where: { email },
            create: {
              email,
              plan: meta.plan,
              status: "active",
              stripeCustomerId:
                typeof session.customer === "string" ? session.customer : null,
            },
            update: {
              plan: meta.plan,
              status: "active",
              stripeCustomerId:
                typeof session.customer === "string" ? session.customer : undefined,
            },
          });
        }
      }
      break;
    }
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
      const user = await db.user.findFirst({ where: { stripeCustomerId: customerId } });
      if (user) {
        const canceled = event.type === "customer.subscription.deleted" || sub.status === "canceled";
        await db.user.update({
          where: { id: user.id },
          data: canceled
            ? { plan: "none", status: "canceled" }
            : { status: ["active", "trialing"].includes(sub.status) ? "active" : "past_due" },
        });
      }
      break;
    }
  }

  return NextResponse.json({ received: true });
}
