"use client";

import { useState } from "react";

export function LoginForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function request() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed.");
      setSent(true);
      setDevLink(data.devLink ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="mt-6 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        <p>Check your inbox — the sign-in link expires in 15 minutes.</p>
        {devLink ? (
          <p className="mt-2">
            Demo mode (no email provider configured):{" "}
            <a href={devLink} className="font-semibold underline">
              click here to sign in
            </a>
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-3">
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <input
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        type="email"
        placeholder="you@company.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && /.+@.+\..+/.test(email) && request()}
      />
      <button
        className="w-full rounded-md bg-[#0f4c81] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0d3f6b] disabled:opacity-50"
        disabled={busy || !/.+@.+\..+/.test(email)}
        onClick={request}
      >
        {busy ? "Sending…" : "Email me a sign-in link"}
      </button>
    </div>
  );
}
