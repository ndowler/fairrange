import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentUser } from "@/lib/auth/session";

const Body = z.object({ brandingName: z.string().max(120) });

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid." }, { status: 400 });

  await db.user.update({
    where: { id: user.id },
    data: { brandingName: parsed.data.brandingName.trim() || null },
  });
  return NextResponse.json({ ok: true });
}
