import { NextResponse } from "next/server";
import { suggestLocations } from "@/data/metros";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  return NextResponse.json({ suggestions: suggestLocations(q) });
}
