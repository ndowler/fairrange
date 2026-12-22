import { PrismaClient } from "@prisma/client";
import { COMPLIANCE_RULES, REVIEWED_AT, REVIEW_DUE_AT } from "../src/data/compliance-rules";
import { buildFixtureCells } from "../src/data/wage-fixtures";
import { OCCUPATIONS } from "../src/data/occupations";

const db = new PrismaClient();

async function main() {
  // Compliance rules — upsert by (jurisdiction, version) so re-seeding is safe.
  for (const r of COMPLIANCE_RULES) {
    await db.complianceRule.upsert({
      where: { jurisdiction_version: { jurisdiction: r.jurisdiction, version: r.version } },
      create: {
        jurisdiction: r.jurisdiction,
        jurisdictionName: r.jurisdictionName,
        version: r.version,
        effectiveDate: new Date(r.effectiveDate),
        requiresRange: r.requiresRange,
        employerSizeThreshold: r.employerSizeThreshold,
        thresholdNote: r.thresholdNote,
        benefitsDisclosure: r.benefitsDisclosure,
        benefitsNote: r.benefitsNote,
        remoteReach: r.remoteReach,
        goodFaithStandard: r.goodFaithStandard,
        summaryMd: r.summaryMd,
        penaltiesMd: r.penaltiesMd,
        primarySourceUrl: r.primarySourceUrl,
        unverifiedFields: r.unverifiedFields.join(","),
        reviewedAt: new Date(REVIEWED_AT),
        reviewDueAt: new Date(REVIEW_DUE_AT),
      },
      update: {
        summaryMd: r.summaryMd,
        penaltiesMd: r.penaltiesMd,
        primarySourceUrl: r.primarySourceUrl,
        requiresRange: r.requiresRange,
        employerSizeThreshold: r.employerSizeThreshold,
        thresholdNote: r.thresholdNote,
        benefitsDisclosure: r.benefitsDisclosure,
        benefitsNote: r.benefitsNote,
        remoteReach: r.remoteReach,
        goodFaithStandard: r.goodFaithStandard,
        effectiveDate: new Date(r.effectiveDate),
        jurisdictionName: r.jurisdictionName,
        unverifiedFields: r.unverifiedFields.join(","),
        reviewedAt: new Date(REVIEWED_AT),
        reviewDueAt: new Date(REVIEW_DUE_AT),
      },
    });
  }
  console.log(`Seeded ${COMPLIANCE_RULES.length} compliance rules.`);

  // Fixture wage cells (demo mode). Live BLS fetches overwrite on cache miss.
  const cells = buildFixtureCells();
  let created = 0;
  for (const c of cells) {
    await db.wageCell.upsert({
      where: {
        socCode_areaType_areaCode_year: {
          socCode: c.socCode,
          areaType: c.areaType,
          areaCode: c.areaCode,
          year: c.year,
        },
      },
      create: {
        socCode: c.socCode,
        areaType: c.areaType,
        areaCode: c.areaCode,
        areaLabel: c.areaLabel,
        year: c.year,
        p10: c.p10,
        p25: c.p25,
        p50: c.p50,
        p75: c.p75,
        p90: c.p90,
        suppressed: c.suppressed,
        source: "fixture",
      },
      update: {},
    });
    created++;
  }
  console.log(`Seeded ${created} wage cells for ${OCCUPATIONS.length} occupations.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
