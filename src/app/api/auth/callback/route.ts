import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/env";
import { createSession } from "@/lib/auth/session";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) return NextResponse.redirect(`${appUrl()}/login?error=missing`);

  const row = await db.loginToken.findUnique({ where: { token } });
  if (!row || row.usedAt || row.expiresAt < new Date()) {
    return NextResponse.redirect(`${appUrl()}/login?error=expired`);
  }

  await db.loginToken.update({ where: { token }, data: { usedAt: new Date() } });
  await createSession(row.userId);
  return NextResponse.redirect(`${appUrl()}/dashboard`);
}
