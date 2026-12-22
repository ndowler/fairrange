import React from "react";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { BLS_CITATION, DISCLAIMER, FIXTURE_NOTICE, ONET_ATTRIBUTION, RULES_NOTICE } from "@/lib/legal";
import type { ReportSnapshot } from "./generate";

const PDF_TEMPLATE_VERSION = "1.0";

const styles = StyleSheet.create({
  page: { padding: 42, fontSize: 9.5, fontFamily: "Helvetica", color: "#1a202c", lineHeight: 1.45 },
  brand: { fontSize: 16, lineHeight: 1.2, fontFamily: "Helvetica-Bold", color: "#0f4c81" },
  brandSub: { fontSize: 8, color: "#64748b", marginTop: 2 },
  h1: { fontSize: 13, fontFamily: "Helvetica-Bold", marginTop: 14, marginBottom: 4 },
  h2: { fontSize: 11, fontFamily: "Helvetica-Bold", marginTop: 12, marginBottom: 3, color: "#0f4c81" },
  rangeBox: {
    marginTop: 10,
    padding: 14,
    backgroundColor: "#f0f6fc",
    borderRadius: 4,
    border: "1 solid #0f4c81",
  },
  rangeText: { fontSize: 20, lineHeight: 1.2, fontFamily: "Helvetica-Bold", color: "#0f4c81" },
  rangeSub: { fontSize: 9, color: "#334155", marginTop: 4 },
  row: { flexDirection: "row", marginBottom: 2 },
  label: { width: 150, fontFamily: "Helvetica-Bold", color: "#475569" },
  value: { flex: 1 },
  note: { marginTop: 3, padding: 6, backgroundColor: "#fef9ec", border: "1 solid #d9c47a", fontSize: 8.5 },
  para: { marginBottom: 4 },
  bullet: { flexDirection: "row", marginBottom: 2 },
  bulletDot: { width: 10 },
  bulletText: { flex: 1 },
  small: { fontSize: 7.5, color: "#64748b" },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 42,
    right: 42,
    fontSize: 7,
    color: "#94a3b8",
    borderTop: "1 solid #e2e8f0",
    paddingTop: 6,
  },
  complianceCard: {
    marginBottom: 10,
    padding: 8,
    border: "1 solid #cbd5e1",
    borderRadius: 3,
  },
  flagged: { color: "#b45309" },
});

function money(n: number): string {
  return "$" + Math.round(n).toLocaleString("en-US");
}

/** Strip minimal markdown (bold + links) for PDF text runs. */
function md(s: string): string {
  return s
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\[(.+?)\]\((.+?)\)/g, "$1")
    .trim();
}

function Bullets({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <View>
      {lines.map((l, i) => (
        <View key={i} style={styles.bullet}>
          <Text style={styles.bulletDot}>{l.startsWith("-") ? "•" : " "}</Text>
          <Text style={styles.bulletText}>{md(l.replace(/^-\s*/, ""))}</Text>
        </View>
      ))}
    </View>
  );
}

export function ReportPdf({
  snapshot,
  reportId,
  hash,
  watermark,
  brandingName,
}: {
  snapshot: ReportSnapshot;
  reportId: string;
  hash: string;
  watermark: string;
  brandingName: string | null;
}) {
  const s = snapshot;
  const hourly = s.employmentType === "hourly";
  const brand = watermark === "subscriber" && brandingName ? brandingName : "FairRange";

  return (
    <Document
      title={`Salary range report — ${s.titleInput}`}
      author={brand}
      subject="Salary range documentation"
    >
      <Page size="LETTER" style={styles.page}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <View>
            <Text style={styles.brand}>{brand}</Text>
            <Text style={styles.brandSub}>
              {watermark === "subscriber"
                ? "Prepared with FairRange — government-data-anchored salary ranges"
                : "Documented salary ranges"}
            </Text>
          </View>
          <View>
            <Text style={styles.small}>Report ID: {reportId}</Text>
            <Text style={styles.small}>Generated: {s.generatedAt.slice(0, 19).replace("T", " ")} UTC</Text>
            {s.clientLabel ? <Text style={styles.small}>Client: {s.clientLabel}</Text> : null}
          </View>
        </View>

        <Text style={styles.h1}>Salary Range Report — {s.titleInput}</Text>
        {s.dataSource === "fixture" ? <Text style={styles.note}>{FIXTURE_NOTICE}</Text> : null}

        <View style={styles.rangeBox}>
          <Text style={styles.rangeText}>
            {hourly
              ? `$${s.display.hourlyMin.toFixed(2)} – $${s.display.hourlyMax.toFixed(2)} / hour`
              : `${money(s.display.min)} – ${money(s.display.max)} / year`}
          </Text>
          <Text style={styles.rangeSub}>
            {hourly
              ? `Annual equivalent (2,080 hours): ${money(s.display.min)} – ${money(s.display.max)}`
              : `Hourly equivalent (2,080 hours): $${s.display.hourlyMin.toFixed(2)} – $${s.display.hourlyMax.toFixed(2)}`}
          </Text>
          <Text style={styles.rangeSub}>
            Anchored at the {s.band.lowPercentile}th–{s.band.highPercentile}th percentile of the
            published wage distribution ({s.level} level). Display values rounded to the nearest $500;
            unrounded band: {money(s.band.min)} – {money(s.band.max)}.
          </Text>
        </View>

        <Text style={styles.h2}>Occupation match & confirmation trail</Text>
        <View style={styles.row}><Text style={styles.label}>Job title entered</Text><Text style={styles.value}>{s.titleInput}</Text></View>
        <View style={styles.row}><Text style={styles.label}>Matched occupation</Text><Text style={styles.value}>{s.socTitle}</Text></View>
        <View style={styles.row}><Text style={styles.label}>SOC code</Text><Text style={styles.value}>{s.socCode}</Text></View>
        <View style={styles.row}>
          <Text style={styles.label}>Confirmation</Text>
          <Text style={styles.value}>
            {s.socConfirmedByUser
              ? `Explicitly confirmed by the requester (match confidence ${(s.socConfidence * 100).toFixed(0)}%).`
              : `Default-confirmed high-confidence match (${(s.socConfidence * 100).toFixed(0)}%), shown to the requester before generation.`}
          </Text>
        </View>

        <Text style={styles.h2}>Data source, geography & vintage</Text>
        <View style={styles.row}><Text style={styles.label}>Data series</Text><Text style={styles.value}>{s.vintage}</Text></View>
        <View style={styles.row}><Text style={styles.label}>Geography used</Text><Text style={styles.value}>{s.areaLabel} ({s.areaTypeUsed} level)</Text></View>
        <View style={styles.row}><Text style={styles.label}>Why this geography</Text><Text style={styles.value}>{s.fallbackReason}</Text></View>
        {s.seriesIds.length > 0 ? (
          <View style={styles.row}><Text style={styles.label}>BLS series IDs</Text><Text style={styles.value}>{s.seriesIds.join(", ")}</Text></View>
        ) : null}
        <View style={styles.row}>
          <Text style={styles.label}>Published percentiles</Text>
          <Text style={styles.value}>
            10th {money(s.percentiles.p10)} · 25th {money(s.percentiles.p25)} · 50th {money(s.percentiles.p50)} · 75th {money(s.percentiles.p75)} · 90th {money(s.percentiles.p90)}
          </Text>
        </View>

        <Text style={styles.h2}>Methodology</Text>
        <Text style={styles.para}>{s.methodology}</Text>

        {s.band.notes.length > 0 ? (
          <View>
            <Text style={styles.h2}>Adjustments & caveats (audit trail)</Text>
            {s.band.notes.map((n, i) => (
              <View key={i} style={styles.note}><Text>{n}</Text></View>
            ))}
          </View>
        ) : null}

        {s.crossCheck ? (
          <View>
            <Text style={styles.h2}>Independent cross-check</Text>
            <Text style={s.crossCheck.flagged ? styles.flagged : undefined}>
              CareerOneStop (US DOL) median for this occupation/location: {money(s.crossCheck.midpoint)} —
              {" "}{(s.crossCheck.divergencePct * 100).toFixed(1)}% divergence from this report&apos;s midpoint.
              {s.crossCheck.flagged
                ? " Divergence exceeds 20%: flagged for methodology review."
                : " Within the 20% quality threshold."}
            </Text>
          </View>
        ) : null}

        <View style={styles.footer} fixed>
          <Text>{DISCLAIMER}</Text>
          <Text render={({ pageNumber, totalPages }) => `${brand} report ${reportId} · page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>

      <Page size="LETTER" style={styles.page}>
        <Text style={styles.h1}>Pay-transparency compliance summary</Text>
        <Text style={[styles.para, styles.small]}>
          Jurisdictions listed most-restrictive-first. Work location: {s.locationInput}
          {s.remoteJurisdictions.length > 0
            ? `; posting is remote-eligible, adding: ${s.remoteJurisdictions.join(", ")}`
            : "; posting is not remote-eligible"}.
          Rule content is versioned; this report displayed the versions noted below. {RULES_NOTICE}
        </Text>

        {s.compliance.map((c) => (
          <View key={c.jurisdiction} style={styles.complianceCard} wrap={false}>
            <Text style={{ fontFamily: "Helvetica-Bold", fontSize: 10.5 }}>
              {c.jurisdictionName} — {c.requiresRange ? "pay range REQUIRED in posting" : "no posting mandate (disclosure duties apply)"}
            </Text>
            <Text style={styles.small}>
              Rule version {c.version} · effective {c.effectiveDate} · as of {c.reviewedAt}
              {c.employerSizeThreshold != null ? ` · threshold: ${c.employerSizeThreshold}+ employees` : ""}
              {c.benefitsDisclosure ? " · benefits disclosure required" : ""}
            </Text>
            <View style={{ marginTop: 3 }}>
              <Bullets text={c.summaryMd} />
            </View>
            {c.goodFaithStandard ? (
              <Text style={{ marginTop: 2 }}>Good-faith standard: {md(c.goodFaithStandard)}</Text>
            ) : null}
            <Text style={{ marginTop: 2 }}>Penalties: {md(c.penaltiesMd)}</Text>
            <Text style={[styles.small, { marginTop: 2 }]}>Primary source: {c.primarySourceUrl}</Text>
          </View>
        ))}

        <Text style={styles.h2}>Attributions</Text>
        <Text style={styles.para}>{BLS_CITATION}</Text>
        <Text style={styles.para}>{ONET_ATTRIBUTION}</Text>

        <Text style={styles.h2}>Document integrity</Text>
        <Text style={styles.small}>
          Reports are immutable once generated; any regeneration produces a new report ID.
          Content hash (SHA-256): {hash}
        </Text>
        <Text style={styles.small}>PDF template version {PDF_TEMPLATE_VERSION} · methodology version {"1.0"}</Text>

        <View style={styles.footer} fixed>
          <Text>{DISCLAIMER}</Text>
          <Text render={({ pageNumber, totalPages }) => `${brand} report ${reportId} · page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export async function renderReportPdf(opts: {
  snapshot: ReportSnapshot;
  reportId: string;
  hash: string;
  watermark: string;
  brandingName: string | null;
}): Promise<Buffer> {
  return renderToBuffer(<ReportPdf {...opts} />);
}
