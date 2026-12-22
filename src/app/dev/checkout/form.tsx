"use client";

import { useState } from "react";

export function DevCheckoutForm({
  type,
  requestId,
  plan,
  initialEmail,
}: {
  type: "report" | "subscription";
  requestId: string | null;
  plan: "pro" | "consultant";
  initialEmail: string;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function complete() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/dev/simulate-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          type === "report" ? { type, requestId, email } : { type, plan, email },
        ),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Simulation failed.");
      window.location.href = data.redirect;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <div className="mt-4 space-y-3">
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <input
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        type="email"
        placeholder="you@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button
        className="w-full rounded-md bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d3f6b] disabled:opacity-50"
        disabled={busy || !/.+@.+\..+/.test(email) || (type === "report" && !requestId)}
        onClick={complete}
      >
        {busy ? "Processing…" : "Complete demo payment"}
      </button>
    </div>
  );
}
