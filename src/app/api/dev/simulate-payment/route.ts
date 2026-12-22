import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { demoAllowed, integrations } from "@/lib/env";
import { createSession } from "@/lib/auth/session";
import { fulfillReportPurchase } from "@/lib/report/fulfill";

const Body = z.discriminatedUnion("type", [
  z.object({ type: z.literal("report"), requestId: z.string(), email: z.string().email() }),
  z.object({
    type: z.literal("subscription"),
    plan: z.enum(["pro", "consultant"]),
    email: z.string().email(),
  }),
]);

/**
 * Demo-mode checkout completion — stands in for the Stripe webhook when no
 * STRIPE_SECRET_KEY is configured. Never available in
 * production builds, or once Stripe is configured.
 */
export async function POST(req: Request) {
  if (!demoAllowed()) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (integrations.stripe) {
    return NextResponse.json(
      { error: "Stripe is configured — use real checkout." },
      { status: 403 },
    );
  }

  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const b = parsed.data;

  if (b.type === "report") {
    const { url } = await fulfillReportPurchase({
      requestId: b.requestId,
      email: b.email,
      stripePaymentId: "simulated_dev_payment",
    });
    return NextResponse.json({ redirect: url });
  }

  const user = await db.user.upsert({
    where: { email: b.email },
    create: { email: b.email, plan: b.plan, status: "active" },
    update: { plan: b.plan, status: "active" },
  });
  await createSession(user.id);
  return NextResponse.json({ redirect: "/dashboard?subscribed=1" });
}
