import type { ComplianceRule } from "@prisma/client";
import type { VerifiableField } from "@/data/compliance-rules";

export function isUnverified(
  rule: Pick<ComplianceRule, "unverifiedFields">,
  field: VerifiableField,
): boolean {
  return rule.unverifiedFields.split(",").includes(field);
}

/** Effective date for display, marked when no official source confirmed it. */
export function effectiveLabel(
  rule: Pick<ComplianceRule, "unverifiedFields" | "effectiveDate">,
): string {
  const date = rule.effectiveDate.toISOString().slice(0, 10);
  return isUnverified(rule, "effectiveDate") ? `${date}, unverified` : date;
}
