import { NextResponse } from "next/server";
import { z } from "zod";
import { AMBIGUITY_GAP, CONFIDENCE_PRESELECT, searchSoc } from "@/lib/soc/search";

const Body = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(10000).optional(),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a job title (2+ characters)." }, { status: 400 });
  }
  const result = await searchSoc(parsed.data.title, parsed.data.description);
  return NextResponse.json({
    ...result,
    preselectThreshold: CONFIDENCE_PRESELECT,
    ambiguityGap: AMBIGUITY_GAP,
  });
}
