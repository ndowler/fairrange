import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { verifyToken } from "@/lib/auth/tokens";
import { purchasedReportUrl } from "./fulfill";

const mocks = vi.hoisted(() => ({ retrieve: vi.fn(), findUnique: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: { report: { findUnique: mocks.findUnique } } }));
vi.mock("@/lib/payments/stripe", () => ({
  REPORT_PRICE_CENTS: 1900,
  SOFT_CAP_REPORTS_PER_MONTH: 100,
  stripe: () => ({ checkout: { sessions: { retrieve: mocks.retrieve } } }),
}));

const paid = { payment_status: "paid", metadata: { type: "report", requestId: "req1" } };
const inDays = (n: number) => new Date(Date.now() + n * 24 * 3600 * 1000);

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "test-placeholder");
  mocks.retrieve.mockReset().mockResolvedValue(paid);
  mocks.findUnique
    .mockReset()
    .mockResolvedValue({ id: "rep1", purchase: { redownloadExpiresAt: inDays(10) } });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("purchasedReportUrl", () => {
  it("gives nothing for a request ID without a checkout session", async () => {
    expect(await purchasedReportUrl("req1", undefined)).toEqual({ status: "unproven" });
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it.each([
    ["unpaid", { ...paid, payment_status: "unpaid" }],
    ["for another request", { ...paid, metadata: { type: "report", requestId: "req2" } }],
  ])("rejects a session that is %s", async (_name, session) => {
    mocks.retrieve.mockResolvedValue(session);
    expect(await purchasedReportUrl("req1", "cs_1")).toEqual({ status: "unproven" });
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("returns a link that ends with the original purchase window", async () => {
    const result = await purchasedReportUrl("req1", "cs_1");
    if (result.status !== "ready") throw new Error("expected a link");
    const token = new URL(result.url).searchParams.get("t")!;
    expect(verifyToken(token)).toBe("report:rep1");
    vi.useFakeTimers({ now: inDays(11) });
    expect(verifyToken(token)).toBeNull();
  });

  it("gives no link after the purchase window", async () => {
    mocks.findUnique.mockResolvedValue({ id: "rep1", purchase: { redownloadExpiresAt: inDays(-1) } });
    expect(await purchasedReportUrl("req1", "cs_1")).toEqual({ status: "unproven" });
  });
});
