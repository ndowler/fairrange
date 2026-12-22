"use client";

import { useState } from "react";
import Link from "next/link";

interface CheckItem {
  label: string;
  status: "pass" | "fail" | "warn" | "info";
  detail: string;
}

interface CheckResult {
  jurisdiction: {
    code: string;
    name: string;
    requiresRange: boolean;
    primarySourceUrl: string;
    version: number;
    reviewedAt: string;
  };
  items: CheckItem[];
  disclaimer: string;
}

const ICON: Record<CheckItem["status"], { glyph: string; cls: string }> = {
  pass: { glyph: "✓", cls: "bg-emerald-100 text-emerald-700" },
  fail: { glyph: "✕", cls: "bg-red-100 text-red-700" },
  warn: { glyph: "!", cls: "bg-amber-100 text-amber-700" },
  info: { glyph: "i", cls: "bg-slate-100 text-slate-600" },
};

export function CheckerForm({
  jurisdictions,
}: {
  jurisdictions: Array<{ code: string; name: string }>;
}) {
  const [email, setEmail] = useState("");
  const [jurisdiction, setJurisdiction] = useState("WA");
  const [postingText, setPostingText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, jurisdiction, postingText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Check failed.");
      setResult(data as CheckResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 space-y-5">
      {error ? (
        <div className="rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {!result ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Jurisdiction</label>
              <select
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                value={jurisdiction}
                onChange={(e) => setJurisdiction(e.target.value)}
              >
                {jurisdictions.map((j) => (
                  <option key={j.code} value={j.code}>
                    {j.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">
                Your email <span className="font-normal text-slate-400">(stored with your check; no email is sent)</span>
              </label>
              <input
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                type="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Posting text</label>
            <textarea
              className="h-48 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              placeholder="Paste the full job posting…"
              value={postingText}
              onChange={(e) => setPostingText(e.target.value)}
            />
          </div>
          <button
            className="rounded-md bg-[#0f4c81] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d3f6b] disabled:opacity-50"
            disabled={busy || !/.+@.+\..+/.test(email) || postingText.trim().length < 30}
            onClick={run}
          >
            {busy ? "Checking…" : "Check my posting"}
          </button>
        </>
      ) : (
        <div className="space-y-4">
          <h2 className="font-semibold">
            {result.jurisdiction.name} checklist{" "}
            <span className="text-xs font-normal text-slate-400">
              (rule v{result.jurisdiction.version}, as of {result.jurisdiction.reviewedAt})
            </span>
          </h2>
          <ul className="space-y-2">
            {result.items.map((item, i) => (
              <li key={i} className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${ICON[item.status].cls}`}
                >
                  {ICON[item.status].glyph}
                </span>
                <span>
                  <span className="block text-sm font-medium">{item.label}</span>
                  <span className="block text-xs text-slate-500">{item.detail}</span>
                </span>
              </li>
            ))}
          </ul>
          <a
            href={result.jurisdiction.primarySourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs text-[#0f4c81] underline"
          >
            Primary source for {result.jurisdiction.name}
          </a>
          <p className="text-xs text-slate-400">{result.disclaimer}</p>

          <div className="rounded-xl border-2 border-[#0f4c81] bg-blue-50 p-5">
            <h3 className="font-semibold">Need the number itself?</h3>
            <p className="mt-1 text-sm text-slate-600">
              Get a documented salary range for this posting, with methodology and this
              checklist in a PDF.
            </p>
            <Link
              href="/new"
              className="mt-3 inline-block rounded-md bg-[#0f4c81] px-5 py-2 text-sm font-semibold text-white hover:bg-[#0d3f6b]"
            >
              Get my range
            </Link>
          </div>

          <button
            className="text-sm text-slate-500 underline"
            onClick={() => setResult(null)}
          >
            Check another posting
          </button>
        </div>
      )}
    </div>
  );
}
