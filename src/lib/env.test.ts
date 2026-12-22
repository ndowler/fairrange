import { afterEach, describe, expect, it, vi } from "vitest";
import { demoAllowed, sessionSecret } from "./env";

afterEach(() => vi.unstubAllEnvs());

describe("production guards", () => {
  it("refuses a missing or empty SESSION_SECRET in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "");
    expect(() => sessionSecret()).toThrow(/SESSION_SECRET/);
    vi.stubEnv("SESSION_SECRET", "real");
    expect(sessionSecret()).toBe("real");
  });

  it("disables demo shortcuts in production only", () => {
    expect(demoAllowed()).toBe(true);
    vi.stubEnv("NODE_ENV", "production");
    expect(demoAllowed()).toBe(false);
  });
});
