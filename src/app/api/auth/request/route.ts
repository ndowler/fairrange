import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { appUrl, demoAllowed, integrations } from "@/lib/env";
import { sendEmail } from "@/lib/email";

const Body = z.object({ email: z.string().email() });

/** Magic-link sign-in: minimal PII, no passwords. */
export async function POST(req: Request) {
  if (!integrations.resend && !demoAllowed()) {
    return NextResponse.json({ error: "Sign-in email is not configured." }, { status: 503 });
  }
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email." }, { status: 400 });
  const email = parsed.data.email.toLowerCase();

  const user = await db.user.upsert({
    where: { email },
    create: { email },
    update: {},
  });

  const token = randomBytes(32).toString("base64url");
  await db.loginToken.create({
    data: { userId: user.id, token, expiresAt: new Date(Date.now() + 15 * 60 * 1000) },
  });

  const link = `${appUrl()}/api/auth/callback?token=${token}`;
  await sendEmail({
    to: email,
    subject: "Sign in to FairRange",
    html: `<p><a href="${link}">Click to sign in to FairRange</a> — the link expires in 15 minutes.</p>`,
  });

  return NextResponse.json({
    ok: true,
    // Demo convenience only: with no email provider configured the link is
    // surfaced in the UI (and server console). Never set in live mode.
    devLink: integrations.resend ? undefined : link,
  });
}
