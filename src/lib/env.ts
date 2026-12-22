/**
 * Feature detection for external integrations.
 *
 * FairRange runs fully offline in "demo mode": every integration has a
 * deterministic fallback (fixture wage data, bundled occupation index,
 * heuristic re-ranking, simulated checkout, console-logged email). Adding the
 * corresponding key flips each integration live — no code changes.
 */
export const integrations = {
  /** BLS Public Data API v2 — live OEWS fetch on cache miss. */
  get bls() {
    return Boolean(process.env.BLS_API_KEY);
  },
  /** O*NET Web Services — live title→SOC keyword search. */
  get onet() {
    return Boolean(process.env.ONET_USERNAME && process.env.ONET_PASSWORD);
  },
  /** CareerOneStop — salary cross-check (best effort). */
  get careerOneStop() {
    return Boolean(
      process.env.CAREERONESTOP_USER_ID && process.env.CAREERONESTOP_API_KEY,
    );
  },
  /** Claude API — SOC re-rank rationale + methodology prose polish. Never numeric. */
  get anthropic() {
    return Boolean(process.env.ANTHROPIC_API_KEY);
  },
  /** Stripe — real checkout + subscriptions. Absent → simulated dev checkout. */
  get stripe() {
    return Boolean(process.env.STRIPE_SECRET_KEY);
  },
  /** Resend — email delivery. Absent → links logged to server console. */
  get resend() {
    return Boolean(process.env.RESEND_API_KEY);
  },
};

export function appUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  // This repo is public: a fallback in production would let anyone forge sessions.
  if (!demoAllowed()) throw new Error("SESSION_SECRET is required in production.");
  return "dev-only-insecure-secret-change-me";
}

/**
 * Simulated checkout and on-screen sign-in links bypass payment and email
 * ownership, so they exist only outside production builds.
 */
export function demoAllowed(): boolean {
  return process.env.NODE_ENV !== "production";
}
