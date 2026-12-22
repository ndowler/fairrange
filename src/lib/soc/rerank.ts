import { integrations } from "@/lib/env";
import type { SocCandidate } from "./types";

/**
 * LLM re-rank of SOC candidates (language only — never wage numbers, never
 * compliance text). Given the title/description and the candidate
 * list, Claude re-orders and writes the one-line "why this matches".
 * Deterministic no-op fallback when no ANTHROPIC_API_KEY is set: candidates
 * keep their engine order and heuristic rationales.
 */
export async function rerankCandidates(
  title: string,
  description: string | undefined,
  candidates: SocCandidate[],
): Promise<SocCandidate[]> {
  if (!integrations.anthropic || candidates.length < 2) return candidates;

  try {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic();
    const msg = await client.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 600,
      messages: [
        {
          role: "user",
          content: [
            "You match job titles to SOC occupation codes. Re-rank the candidates for this posting",
            "and give each a one-line reason grounded in the title/description. Do not invent codes;",
            "only reorder and explain the provided candidates.",
            "",
            `Job title: ${title}`,
            description ? `Job description (excerpt): ${description.slice(0, 1500)}` : "",
            "",
            "Candidates (JSON):",
            JSON.stringify(candidates.map(({ soc, title: t }) => ({ soc, title: t }))),
            "",
            'Reply with ONLY a JSON array: [{"soc": "...", "confidence": 0-1, "why": "one line"}]',
            "ordered best-first. Confidence reflects how certain the match is for THIS posting.",
          ]
            .filter(Boolean)
            .join("\n"),
        },
      ],
    });

    const text = msg.content.find((b) => b.type === "text")?.text ?? "";
    const jsonStart = text.indexOf("[");
    const jsonEnd = text.lastIndexOf("]");
    if (jsonStart === -1 || jsonEnd === -1) return candidates;
    const ranked = JSON.parse(text.slice(jsonStart, jsonEnd + 1)) as Array<{
      soc: string;
      confidence: number;
      why: string;
    }>;

    const byCode = new Map(candidates.map((c) => [c.soc, c]));
    const out: SocCandidate[] = [];
    for (const r of ranked) {
      const base = byCode.get(r.soc);
      if (!base) continue; // LLM may not invent candidates
      out.push({
        ...base,
        confidence: clamp01(r.confidence),
        why: r.why?.slice(0, 200) || base.why,
      });
      byCode.delete(r.soc);
    }
    out.push(...byCode.values()); // anything the LLM dropped keeps engine order
    return out;
  } catch (err) {
    console.warn("[soc] LLM re-rank failed; using engine order:", err);
    return candidates;
  }
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0.5));
}
