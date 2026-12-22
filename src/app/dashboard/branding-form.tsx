"use client";

import { useState } from "react";

export function BrandingForm({ initialName }: { initialName: string }) {
  const [name, setName] = useState(initialName);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setSaved(false);
    const res = await fetch("/api/account/branding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ brandingName: name }),
    });
    setBusy(false);
    if (res.ok) setSaved(true);
  }

  return (
    <div className="mt-3 flex gap-2">
      <input
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
        placeholder="e.g. Acme HR Consulting"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <button
        className="rounded-md bg-[#0f4c81] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        disabled={busy}
        onClick={save}
      >
        {saved ? "Saved ✓" : busy ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
