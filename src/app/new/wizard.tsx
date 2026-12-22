"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Level = "entry" | "mid" | "senior" | "executive";

interface Candidate {
  soc: string;
  title: string;
  confidence: number;
  why: string;
  fromLearnedCache?: boolean;
}

interface SocResult {
  candidates: Candidate[];
  ambiguous: boolean;
  engine: string;
  preselectThreshold: number;
}

interface Preview {
  requestId: string;
  subscriber: boolean;
  soc: { code: string; title: string };
  level: Level;
  employmentType: string;
  geography: { label: string; level: string; reason: string };
  vintage: string;
  demoData: boolean;
  band:
    | {
        kind: "exact";
        min: number;
        max: number;
        hourlyMin: number;
        hourlyMax: number;
        rawMin: number;
        rawMax: number;
        percentiles: { p10: number; p25: number; p50: number; p75: number; p90: number };
      }
    | {
        kind: "approx";
        approxMin: number;
        approxMax: number;
        lowPercentile: number;
        highPercentile: number;
      };
  notes: string[];
  compliance: {
    jurisdictions: Array<{
      code: string;
      name: string;
      requiresRange: boolean;
      benefitsDisclosure: boolean;
      threshold: number | null;
      viaRemote: boolean;
    }>;
    upcomingSoon: Array<{ name: string; effectiveDate: string }>;
  };
}

const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

const inputCls =
  "w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-[#0f4c81] focus:outline-none focus:ring-1 focus:ring-[#0f4c81]";
const btnPrimary =
  "rounded-md bg-[#0f4c81] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0d3f6b] disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost =
  "rounded-md border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-600 hover:border-slate-400";

export function RangeWizard({
  subscriber,
  email,
}: {
  subscriber: boolean;
  email: string | null;
}) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Step 1 — role inputs
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [level, setLevel] = useState<Level>("mid");
  const [employmentType, setEmploymentType] = useState<"salaried" | "hourly">("salaried");
  const [clientLabel, setClientLabel] = useState("");

  // Step 2 — SOC confirm gate
  const [socResult, setSocResult] = useState<SocResult | null>(null);
  const [chosenSoc, setChosenSoc] = useState<Candidate | null>(null);
  const [userConfirmed, setUserConfirmed] = useState(false);

  // Step 3 — remote prompt
  const [remoteEligible, setRemoteEligible] = useState<boolean | null>(null);

  // Step 4 — preview + purchase/generate
  const [preview, setPreview] = useState<Preview | null>(null);
  const [guestEmail, setGuestEmail] = useState(email ?? "");
  const [minOverride, setMinOverride] = useState("");
  const [maxOverride, setMaxOverride] = useState("");

  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onLocationChange = useCallback((v: string) => {
    setLocation(v);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(async () => {
      if (v.trim().length < 2) return setSuggestions([]);
      const res = await fetch(`/api/locations?q=${encodeURIComponent(v)}`);
      const data = await res.json();
      setSuggestions(data.suggestions ?? []);
    }, 150);
  }, []);

  useEffect(() => () => { if (debounce.current) clearTimeout(debounce.current); }, []);

  async function findOccupation() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/soc/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description: description || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed.");
      const result = data as SocResult;
      if (result.candidates.length === 0) {
        throw new Error(
          "No occupation match found for that title. Try a more standard title (e.g. \"Maintenance Supervisor\").",
        );
      }
      setSocResult(result);
      const top = result.candidates[0];
      const preselect = !result.ambiguous && top.confidence >= result.preselectThreshold;
      setChosenSoc(preselect ? top : null);
      setUserConfirmed(false);
      setStep(2);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function loadPreview(remote: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/range/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description: description || undefined,
          location,
          level,
          employmentType,
          soc: {
            code: chosenSoc!.soc,
            title: chosenSoc!.title,
            confidence: chosenSoc!.confidence,
            confirmedByUser: userConfirmed,
          },
          remoteEligible: remote,
          clientLabel: clientLabel || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not compute a range.");
      setPreview(data as Preview);
      setStep(4);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function buyReport() {
    if (!preview) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "report", requestId: preview.requestId, email: guestEmail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Checkout failed.");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  async function generateNow() {
    if (!preview) return;
    setBusy(true);
    setError(null);
    try {
      const adjustments =
        minOverride || maxOverride
          ? {
              minOverride: minOverride ? Number(minOverride) : undefined,
              maxOverride: maxOverride ? Number(maxOverride) : undefined,
            }
          : undefined;
      const res = await fetch("/api/report/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: preview.requestId, adjustments }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Generation failed.");
      router.push(`/report/${data.reportId}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  return (
    <div className="mt-8">
      <ol className="mb-8 flex gap-2 text-xs font-medium">
        {["Role", "Occupation", "Remote reach", "Your range"].map((label, i) => (
          <li
            key={label}
            className={`rounded-full px-3 py-1 ${
              step === i + 1
                ? "bg-[#0f4c81] text-white"
                : step > i + 1
                  ? "bg-blue-100 text-[#0f4c81]"
                  : "bg-slate-100 text-slate-400"
            }`}
          >
            {i + 1}. {label}
          </li>
        ))}
      </ol>

      {error ? (
        <div className="mb-6 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {step === 1 ? (
        <div className="space-y-5">
          <div>
            <label className="mb-1 block text-sm font-medium">Job title</label>
            <input
              className={inputCls}
              placeholder="e.g. Maintenance Supervisor"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">
              Job description <span className="font-normal text-slate-400">(optional — improves the match)</span>
            </label>
            <textarea
              className={`${inputCls} h-24`}
              placeholder="Paste the posting or a few duties…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="relative">
            <label className="mb-1 block text-sm font-medium">Work location</label>
            <input
              className={inputCls}
              placeholder='City, ST — e.g. "Spokane, WA"'
              value={location}
              onChange={(e) => onLocationChange(e.target.value)}
            />
            {suggestions.length > 0 ? (
              <ul className="absolute z-10 mt-1 w-full rounded-md border border-slate-200 bg-white shadow">
                {suggestions.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      className="w-full px-3 py-2 text-left text-sm hover:bg-blue-50"
                      onClick={() => {
                        setLocation(s);
                        setSuggestions([]);
                      }}
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Experience level</label>
              <select
                className={inputCls}
                value={level}
                onChange={(e) => setLevel(e.target.value as Level)}
              >
                <option value="entry">Entry (10th–40th percentile)</option>
                <option value="mid">Mid (25th–75th percentile)</option>
                <option value="senior">Senior (50th–90th percentile)</option>
                <option value="executive">Executive (75th–90th percentile)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Pay basis</label>
              <select
                className={inputCls}
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value as "salaried" | "hourly")}
              >
                <option value="salaried">Salaried (annual)</option>
                <option value="hourly">Hourly</option>
              </select>
            </div>
          </div>
          {subscriber ? (
            <div>
              <label className="mb-1 block text-sm font-medium">
                Client label <span className="font-normal text-slate-400">(optional — for your report history)</span>
              </label>
              <input
                className={inputCls}
                placeholder="e.g. Acme Manufacturing"
                value={clientLabel}
                onChange={(e) => setClientLabel(e.target.value)}
              />
            </div>
          ) : null}
          <button
            className={btnPrimary}
            disabled={busy || title.trim().length < 2 || location.trim().length < 2}
            onClick={findOccupation}
          >
            {busy ? "Matching occupation…" : "Continue"}
          </button>
        </div>
      ) : null}

      {step === 2 && socResult ? (
        <div className="space-y-4">
          <h2 className="font-semibold">Confirm the occupation match</h2>
          <p className="text-sm text-slate-600">
            {socResult.ambiguous
              ? "This title matches more than one occupation. Which is closest to the role's primary duties?"
              : chosenSoc
                ? "High-confidence match preselected — confirm it or pick a different occupation."
                : "Pick the occupation that best matches the role's primary duties."}
          </p>
          <div className="space-y-2">
            {socResult.candidates.slice(0, socResult.ambiguous ? 3 : 5).map((c) => (
              <label
                key={c.soc}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${
                  chosenSoc?.soc === c.soc
                    ? "border-[#0f4c81] bg-blue-50"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <input
                  type="radio"
                  name="soc"
                  className="mt-1"
                  checked={chosenSoc?.soc === c.soc}
                  onChange={() => {
                    setChosenSoc(c);
                    setUserConfirmed(true);
                  }}
                />
                <span>
                  <span className="block text-sm font-medium">
                    {c.title} <span className="text-slate-400">· SOC {c.soc}</span>
                    {c.fromLearnedCache ? (
                      <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-700">
                        previously confirmed
                      </span>
                    ) : null}
                  </span>
                  <span className="block text-xs text-slate-500">
                    {c.why} · confidence {(c.confidence * 100).toFixed(0)}%
                  </span>
                </span>
              </label>
            ))}
          </div>
          <div className="flex gap-3">
            <button className={btnGhost} onClick={() => setStep(1)}>Back</button>
            <button
              className={btnPrimary}
              disabled={!chosenSoc}
              onClick={() => setStep(3)}
            >
              {userConfirmed ? "Confirm and continue" : "Looks right — continue"}
            </button>
          </div>
          <p className="text-xs text-slate-400">
            The SOC code and how it was confirmed appear on your report — no range is
            ever produced from a silent guess.
          </p>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-4">
          <h2 className="font-semibold">Is this posting open to remote candidates?</h2>
          <p className="text-sm text-slate-600">
            Several pay-transparency laws (Colorado, California, Washington, New York,
            Illinois, Maryland…) reach postings that remote candidates in those states
            could fill — even if your office is elsewhere. If the role can be
            performed remotely, we&apos;ll include those jurisdictions in your checklist.
            We could not confirm how Hawaii, Minnesota and DC treat remote jobs, so check those yourself.
          </p>
          <div className="flex gap-3">
            <button
              className={remoteEligible === true ? btnPrimary : btnGhost}
              onClick={() => setRemoteEligible(true)}
            >
              Yes — remote-eligible
            </button>
            <button
              className={remoteEligible === false ? btnPrimary : btnGhost}
              onClick={() => setRemoteEligible(false)}
            >
              No — on-site / local only
            </button>
          </div>
          <div className="flex gap-3 pt-2">
            <button className={btnGhost} onClick={() => setStep(2)}>Back</button>
            <button
              className={btnPrimary}
              disabled={busy || remoteEligible === null}
              onClick={() => loadPreview(remoteEligible!)}
            >
              {busy ? "Computing range…" : "Get my range"}
            </button>
          </div>
        </div>
      ) : null}

      {step === 4 && preview ? (
        <div className="space-y-6">
          {preview.demoData ? (
            <div className="rounded-md border border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-800">
              Demo mode: illustrative fixture wage data. Add a BLS API key to serve
              live OEWS figures.
            </div>
          ) : null}

          <div className="rounded-xl border-2 border-[#0f4c81] bg-blue-50 p-6 text-center">
            {preview.band.kind === "exact" ? (
              <>
                <div className="text-3xl font-bold text-[#0f4c81]">
                  {preview.employmentType === "hourly"
                    ? `$${preview.band.hourlyMin.toFixed(2)} – $${preview.band.hourlyMax.toFixed(2)} / hour`
                    : `${money(preview.band.min)} – ${money(preview.band.max)}`}
                </div>
                <div className="mt-1 text-sm text-slate-600">
                  {preview.employmentType === "hourly"
                    ? `Annual equivalent: ${money(preview.band.min)} – ${money(preview.band.max)}`
                    : `Hourly equivalent: $${preview.band.hourlyMin.toFixed(2)} – $${preview.band.hourlyMax.toFixed(2)}`}
                </div>
              </>
            ) : (
              <>
                <div className="text-3xl font-bold tracking-wider text-[#0f4c81] blur-[6px] select-none">
                  {money(preview.band.approxMin)} – {money(preview.band.approxMax)}
                </div>
                <div className="mt-2 text-sm font-medium text-slate-700">
                  Approximate band: {money(preview.band.approxMin)} –{" "}
                  {money(preview.band.approxMax)} (rounded to $5,000)
                </div>
                <div className="text-xs text-slate-500">
                  The exact range, percentile anchors, and the full PDF
                  unlock with the $19 report.
                </div>
              </>
            )}
          </div>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 p-3">
              <dt className="text-xs font-semibold uppercase text-slate-400">Occupation</dt>
              <dd>{preview.soc.title} (SOC {preview.soc.code})</dd>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <dt className="text-xs font-semibold uppercase text-slate-400">Geography used</dt>
              <dd>{preview.geography.label} ({preview.geography.level} level)</dd>
              <dd className="mt-1 text-xs text-slate-500">{preview.geography.reason}</dd>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <dt className="text-xs font-semibold uppercase text-slate-400">Data vintage</dt>
              <dd>{preview.vintage}</dd>
            </div>
            <div className="rounded-lg border border-slate-200 p-3">
              <dt className="text-xs font-semibold uppercase text-slate-400">
                Compliance jurisdictions
              </dt>
              <dd className="flex flex-wrap gap-1 pt-1">
                {preview.compliance.jurisdictions.map((j) => (
                  <span
                    key={j.code}
                    title={j.viaRemote ? "Included because the posting is remote-eligible" : "Work location"}
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      j.requiresRange
                        ? "bg-red-100 text-red-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {j.name}
                    {j.viaRemote ? " (remote)" : ""}
                  </span>
                ))}
                {preview.compliance.jurisdictions.length === 0 ? (
                  <span className="text-xs text-slate-500">
                    No pay-transparency posting mandate tracked for this location.
                  </span>
                ) : null}
              </dd>
            </div>
          </dl>

          {preview.notes.length > 0 ? (
            <ul className="space-y-1 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              {preview.notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          ) : null}

          {preview.compliance.upcomingSoon.length > 0 ? (
            <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-xs text-blue-800">
              Heads-up:{" "}
              {preview.compliance.upcomingSoon
                .map((u) => `${u.name} rules take effect ${u.effectiveDate}`)
                .join("; ")}
              .
            </div>
          ) : null}

          {preview.subscriber ? (
            <div className="space-y-4 rounded-xl border border-slate-200 p-5">
              <h3 className="font-semibold">Adjust the band (optional)</h3>
              <p className="text-xs text-slate-500">
                You can tighten the band freely. It can&apos;t go below the 10th
                percentile, and anything above the 90th percentile is flagged on the
                report. Every adjustment is logged in the audit trail.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  className={inputCls}
                  placeholder="Minimum (annual $)"
                  inputMode="numeric"
                  value={minOverride}
                  onChange={(e) => setMinOverride(e.target.value.replace(/[^0-9]/g, ""))}
                />
                <input
                  className={inputCls}
                  placeholder="Maximum (annual $)"
                  inputMode="numeric"
                  value={maxOverride}
                  onChange={(e) => setMaxOverride(e.target.value.replace(/[^0-9]/g, ""))}
                />
              </div>
              <button className={btnPrimary} disabled={busy} onClick={generateNow}>
                {busy ? "Generating…" : "Generate report"}
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl border border-slate-200 p-5">
              <h3 className="font-semibold">Get the full report — $19</h3>
              <p className="text-xs text-slate-500">
                Exact range, percentile anchors, plain-English methodology, data
                series + vintage, and the compliance checklist — as a PDF you can
                file. Delivered by email with a 30-day re-download link. No account
                needed.
              </p>
              <input
                className={inputCls}
                type="email"
                placeholder="you@company.com"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
              />
              <button
                className={btnPrimary}
                disabled={busy || !/.+@.+\..+/.test(guestEmail)}
                onClick={buyReport}
              >
                {busy ? "Redirecting…" : "Get full report — $19"}
              </button>
              <p className="text-xs text-slate-400">
                Posting 3+ roles this quarter? Plans start at $29/mo —{" "}
                <a href="/pricing" className="underline">see plans</a>.
              </p>
            </div>
          )}

          <button className={btnGhost} onClick={() => { setStep(1); setPreview(null); }}>
            Start over
          </button>
        </div>
      ) : null}
    </div>
  );
}
