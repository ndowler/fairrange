import { describe, expect, it } from "vitest";
import type { ComplianceRule } from "@prisma/client";
import { COMPLIANCE_RULES } from "@/data/compliance-rules";
import { checkPosting, detectPayRange } from "./checker";

describe("detectPayRange", () => {
  it("detects $X - $Y ranges", () => {
    const r = detectPayRange("Pay: $70,000 - $95,000 per year DOE");
    expect(r.found).toBe(true);
    expect(r.openEnded).toBe(false);
  });
  it("detects 'to' ranges", () => {
    expect(detectPayRange("Salary $55,000 to $65,000").found).toBe(true);
  });
  it("flags open-ended '$X and up'", () => {
    const r = detectPayRange("Starting at $20/hour and up!");
    expect(r.found).toBe(true);
    expect(r.openEnded).toBe(true);
  });
  it("flags 'up to $X' as open-ended", () => {
    const r = detectPayRange("Earn up to $50,000");
    expect(r.openEnded).toBe(true);
  });
  it("returns not-found for postings without pay info", () => {
    expect(detectPayRange("Great culture, competitive pay, apply now").found).toBe(false);
  });
});

const waRule = {
  id: "x",
  jurisdiction: "WA",
  jurisdictionName: "Washington",
  version: 2,
  effectiveDate: new Date("2023-01-01"),
  requiresRange: true,
  employerSizeThreshold: 15,
  thresholdNote: null,
  benefitsDisclosure: true,
  benefitsNote: null,
  remoteReach: true,
  goodFaithStandard: null,
  summaryMd: "-",
  penaltiesMd: "-",
  primarySourceUrl: "https://example.gov",
  unverifiedFields: "",
  reviewedAt: new Date(),
  reviewDueAt: new Date(),
} satisfies ComplianceRule;

describe("checkPosting", () => {
  it("passes range + fails missing benefits under a WA-style rule", () => {
    const items = checkPosting(
      "Maintenance Supervisor. Pay: $70,000 - $95,000 per year. Apply today!",
      waRule,
    );
    expect(items.find((i) => i.label === "Pay range present")?.status).toBe("pass");
    expect(items.find((i) => i.label === "Benefits described")?.status).toBe("fail");
  });

  it("fails when no range is present under a mandate", () => {
    const items = checkPosting(
      "Maintenance Supervisor position with competitive compensation and full benefits including 401k.",
      waRule,
    );
    expect(items.find((i) => i.label === "Pay range present")?.status).toBe("fail");
    expect(items.find((i) => i.label === "Benefits described")?.status).toBe("pass");
  });

  it("marks open-ended ranges as failing", () => {
    const items = checkPosting("Pay $25/hour and up plus medical benefits", waRule);
    expect(items.find((i) => i.label === "Open-ended range")?.status).toBe("fail");
  });

  it("returns uncertain, never pass or fail, for unverified fields", () => {
    const rule = { ...waRule, unverifiedFields: "requiresRange,benefitsDisclosure,remoteReach" };
    for (const text of ["Pay: $70,000 - $95,000 plus health benefits", "Great culture, apply now"]) {
      const statuses = checkPosting(text, rule).map((i) => i.status);
      expect(statuses).toContain("warn");
      expect(statuses).not.toContain("pass");
      expect(statuses).not.toContain("fail");
    }
  });
});

describe("compliance rule data", () => {
  const byCode = new Map(COMPLIANCE_RULES.map((r) => [r.jurisdiction, r]));

  it("gives every rule a unique code and an https source", () => {
    expect(byCode.size).toBe(COMPLIANCE_RULES.length);
    for (const r of COMPLIANCE_RULES) expect(r.primarySourceUrl).toMatch(/^https:\/\//);
  });

  it("does not demand a posted range where disclosure is only on request or after interview", () => {
    expect(COMPLIANCE_RULES.filter((r) => !r.requiresRange).map((r) => r.jurisdiction)).toEqual(["NV", "RI"]);
  });

  it("does not demand benefits in DC postings", () => {
    expect(byCode.get("DC")?.benefitsDisclosure).toBe(false);
  });
});
