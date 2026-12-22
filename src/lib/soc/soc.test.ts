import { describe, expect, it } from "vitest";
import { offlineSearch } from "./offline";
import { normalizeTitle } from "./normalize";

describe("normalizeTitle", () => {
  it("lowercases, strips punctuation, collapses whitespace", () => {
    expect(normalizeTitle("  Sr.  Maintenance   Supervisor! ")).toBe("sr maintenance supervisor");
    expect(normalizeTitle("Office Manager/Bookkeeper")).toBe("office manager/bookkeeper");
  });
});

describe("offlineSearch", () => {
  it("demo title resolves to 49-1011 with preselect confidence", () => {
    const results = offlineSearch("Maintenance Supervisor");
    expect(results[0].soc).toBe("49-1011");
    expect(results[0].confidence).toBeGreaterThanOrEqual(0.85);
  });

  it("short alternate titles do not substring-match unrelated titles", () => {
    // "ma" (Medical Assistants) must not fire on "MAintenance Supervisor"
    const results = offlineSearch("Maintenance Supervisor");
    const medical = results.find((r) => r.soc === "31-9092");
    expect(medical?.confidence ?? 0).toBeLessThan(0.5);
  });

  it("hybrid titles surface both plausible occupations (ambiguity input)", () => {
    const results = offlineSearch("Office Manager/Bookkeeper");
    const top3 = results.slice(0, 3).map((r) => r.soc);
    expect(top3).toContain("43-1011"); // office supervisors
    expect(top3).toContain("43-3031"); // bookkeepers
  });

  it("exact alt-title matches score highest", () => {
    const results = offlineSearch("bookkeeper");
    expect(results[0].soc).toBe("43-3031");
    expect(results[0].confidence).toBeGreaterThanOrEqual(0.9);
  });
});
