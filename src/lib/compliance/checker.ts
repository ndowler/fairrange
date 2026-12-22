import type { ComplianceRule } from "@prisma/client";
import { effectiveLabel, isUnverified } from "./unverified";

export interface CheckItem {
  label: string;
  status: "pass" | "fail" | "warn" | "info";
  detail: string;
}

/**
 * Heuristic posting checks for the free "Is my posting compliant?" tool
 * Pattern-based, no wage data shown, clearly labeled a heuristic
 * screen — not legal review.
 */
export function checkPosting(postingText: string, rule: ComplianceRule): CheckItem[] {
  const text = postingText.toLowerCase();
  const items: CheckItem[] = [];

  const hasRange = detectPayRange(postingText);
  const hasSingleRate = /\$\s?\d[\d,]*(\.\d+)?\s*(per\s+(hour|year|annum)|\/\s*(hr|hour|yr|year)|hourly|annually)?/i.test(postingText);

  if (isUnverified(rule, "requiresRange")) {
    items.push({
      label: "Pay range present",
      status: "warn",
      detail: `Uncertain: we could not confirm at an official source whether ${rule.jurisdictionName} requires a range in postings. Check the source link.`,
    });
  } else if (rule.requiresRange) {
    if (hasRange.found) {
      items.push({
        label: "Pay range present",
        status: "pass",
        detail: `Detected a range: "${hasRange.excerpt}". ${rule.jurisdictionName} requires the posting to state the range.`,
      });
      if (hasRange.openEnded) {
        items.push({
          label: "Open-ended range",
          status: "fail",
          detail: `The range looks open-ended ("${hasRange.excerpt}"). Several jurisdictions (e.g. NYC, Minnesota) require both a minimum AND a maximum.`,
        });
      }
    } else if (hasSingleRate) {
      items.push({
        label: "Pay range present",
        status: "warn",
        detail: "A single pay rate was detected but no range. A fixed rate can be compliant in some jurisdictions when that is the actual offer — verify against the rule text.",
      });
    } else {
      items.push({
        label: "Pay range present",
        status: "fail",
        detail: `No salary or wage range detected. ${rule.jurisdictionName} requires covered postings to include one (effective ${effectiveLabel(rule)}). Exceptions can apply, for example to commission-only jobs.`,
      });
    }
  } else {
    items.push({
      label: "Posting-level range",
      status: "info",
      detail: `${rule.jurisdictionName} does not currently require a range in the posting itself — but disclosure duties apply (see summary below).`,
    });
  }

  if (isUnverified(rule, "benefitsDisclosure")) {
    items.push({
      label: "Benefits described",
      status: "warn",
      detail: `Uncertain: we could not confirm at an official source whether ${rule.jurisdictionName} requires benefits in postings. Check the source link.`,
    });
  } else if (rule.benefitsDisclosure) {
    const benefitsHit = /(benefit|health|dental|vision|401\s?\(?k\)?|retirement|pto|paid time off|vacation|insurance|bonus|commission|equity|stock)/i.test(text);
    items.push(
      benefitsHit
        ? {
            label: "Benefits described",
            status: "pass",
            detail: `Benefits/other-compensation language detected. ${rule.jurisdictionName} requires a general description of benefits and other compensation.`,
          }
        : {
            label: "Benefits described",
            status: "fail",
            detail: `${rule.jurisdictionName} requires a general description of benefits and other compensation in the posting — none detected. ${rule.benefitsNote ?? ""}`,
          },
    );
  }

  if (rule.employerSizeThreshold != null && rule.employerSizeThreshold > 1) {
    items.push({
      label: "Employer-size threshold",
      status: "info",
      detail: `${isUnverified(rule, "employerSizeThreshold") ? "Unverified: this" : "This"} rule covers employers with ${rule.employerSizeThreshold}+ employees. ${rule.thresholdNote ?? ""}`,
    });
  }

  if (isUnverified(rule, "remoteReach")) {
    items.push({
      label: "Remote reach",
      status: "warn",
      detail: `Uncertain: we could not confirm at an official source how ${rule.jurisdictionName}'s law treats remote jobs based elsewhere.`,
    });
  } else if (rule.remoteReach) {
    items.push({
      label: "Remote reach",
      status: "info",
      detail: `${rule.jurisdictionName}'s law can reach remote-eligible postings, even if your office is elsewhere. Check the source for when it applies.`,
    });
  }

  return items;
}

/** Detect "$X – $Y"-style ranges (and open-ended variants). */
export function detectPayRange(text: string): {
  found: boolean;
  openEnded: boolean;
  excerpt: string;
} {
  const rangeRe = /\$\s?(\d[\d,]*(?:\.\d+)?)\s?(?:k)?\s*(?:-|–|—|to|through)\s*\$?\s?(\d[\d,]*(?:\.\d+)?)\s?(?:k)?/i;
  const m = text.match(rangeRe);
  if (m) {
    return { found: true, openEnded: false, excerpt: m[0].trim() };
  }
  const openRe = /\$\s?\d[\d,]*(?:\.\d+)?\s?(?:k)?(?:\s*(?:\/|per\s+)?\s*(?:hr|hour|yr|year|annum|annually|hourly))?\s*(?:\+|and up|or more|minimum)/i;
  const o = text.match(openRe);
  if (o) {
    return { found: true, openEnded: true, excerpt: o[0].trim() };
  }
  const upToRe = /(?:up to|maximum(?: of)?)\s*\$\s?\d[\d,]*(?:\.\d+)?/i;
  const u = text.match(upToRe);
  if (u) {
    return { found: true, openEnded: true, excerpt: u[0].trim() };
  }
  return { found: false, openEnded: false, excerpt: "" };
}
