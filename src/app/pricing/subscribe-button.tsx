"use client";

import { useState } from "react";

export function SubscribeButton({
  plan,
  signedIn,
}: {
  plan: "pro" | "consultant";
  signedIn: boolean;
}) {
  const [email, setEmail] = useState("");
  const [askEmail, setAskEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function subscribe(withEmail?: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "subscription", plan, email: withEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Checkout failed.");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  const cls =
    "block w-full rounded-md bg-[#0f4c81] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#0d3f6b] disabled:opacity-50";

  if (!signedIn && askEmail) {
    return (
      <div className="space-y-2">
        {error ? <p className="text-xs text-red-600">{error}</p> : null}
        <input
          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoFocus
        />
        <button
          className={cls}
          disabled={busy || !/.+@.+\..+/.test(email)}
          onClick={() => subscribe(email)}
        >
          {busy ? "Redirecting…" : "Continue to checkout"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      <button
        className={cls}
        disabled={busy}
        onClick={() => (signedIn ? subscribe() : setAskEmail(true))}
      >
        {busy ? "Redirecting…" : "Subscribe"}
      </button>
    </div>
  );
}
