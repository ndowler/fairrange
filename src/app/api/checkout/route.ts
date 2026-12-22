import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth/session";
import { demoAllowed, integrations } from "@/lib/env";
import {
  createReportCheckout,
  createSubscriptionCheckout,
} from "@/lib/payments/stripe";

const Body = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("report"),
    requestId: z.string(),
    email: z.string().email(),
  }),
  z.object({
    type: z.literal("subscription"),
    plan: z.enum(["pro", "consultant"]),
    email: z.string().email().optional(),
  }),
]);

export async function POST(req: Request) {
  if (!integrations.stripe && !demoAllowed()) {
    return NextResponse.json({ error: "Payments are not configured." }, { status: 503 });
  }
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const b = parsed.data;

  if (b.type === "report") {
    const request = await db.reportRequest.findUnique({ where: { id: b.requestId } });
    if (!request) return NextResponse.json({ error: "Request not found." }, { status: 404 });
    const url = await createReportCheckout(b.requestId, b.email);
    return NextResponse.json({ url });
  }

  const user = await currentUser();
  const email = user?.email ?? b.email;
  if (!email) {
    return NextResponse.json({ error: "Email required to subscribe." }, { status: 400 });
  }
  const url = await createSubscriptionCheckout(b.plan, email, user?.stripeCustomerId);
  return NextResponse.json({ url });
}
