import { describe, expect, it } from "vitest";
import { signToken, verifyToken } from "./tokens";

describe("signed tokens", () => {
  it("round-trips a payload", () => {
    const t = signToken("report:abc123", 60_000);
    expect(verifyToken(t)).toBe("report:abc123");
  });

  it("rejects expired tokens", () => {
    const t = signToken("report:abc123", -1000);
    expect(verifyToken(t)).toBeNull();
  });

  it("rejects tampered payloads", () => {
    const t = signToken("report:abc123", 60_000);
    expect(verifyToken(t.replace("abc123", "zzz999"))).toBeNull();
  });

  it("rejects tampered signatures and garbage", () => {
    const t = signToken("report:abc123", 60_000);
    expect(verifyToken(t.slice(0, -2) + "xx")).toBeNull();
    expect(verifyToken("not-a-token")).toBeNull();
    expect(verifyToken("")).toBeNull();
  });
});
