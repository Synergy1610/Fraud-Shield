import { jsPDF } from "jspdf";
import type { ConfidenceLevel, Report, UrlCheck } from "./schemas";

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 48;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const BOTTOM = PAGE_HEIGHT - MARGIN - 18;
const LINE_HEIGHT = 14;

const RISK_LABELS = {
  low: "LOW RISK",
  suspicious: "SUSPICIOUS",
  high: "HIGH RISK",
} as const;

const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

export type ReportPdfInput = {
  report: Report;
  urlChecks: UrlCheck[];
  generatedAt?: Date;
};

function clean(text: string): string {
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/\u20B9/g, "Rs ")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "?");
}

function ensureSpace(doc: jsPDF, y: number, needed: number): number {
  if (y + needed > BOTTOM) {
    doc.addPage();
    return MARGIN + 8;
  }
  return y;
}

function writeHeading(doc: jsPDF, title: string, y: number): number {
  y = ensureSpace(doc, y, 34);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11.5);
  doc.setTextColor(20);
  doc.text(clean(title).toUpperCase(), MARGIN, y);
  y += 5;
  doc.setDrawColor(210);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  return y + 15;
}

function writeParagraph(
  doc: jsPDF,
  text: string,
  y: number,
  options: { size?: number; italic?: boolean; bold?: boolean; color?: number } = {},
): number {
  doc.setFont("helvetica", options.bold ? "bold" : options.italic ? "italic" : "normal");
  doc.setFontSize(options.size ?? 10.5);
  doc.setTextColor(options.color ?? 30);

  const lines = doc.splitTextToSize(clean(text), CONTENT_WIDTH) as string[];
  for (const line of lines) {
    y = ensureSpace(doc, y, LINE_HEIGHT);
    doc.text(line, MARGIN, y);
    y += LINE_HEIGHT;
  }
  return y;
}

function writeBullets(
  doc: jsPDF,
  items: string[],
  y: number,
  empty: string,
  size = 10.5,
): number {
  if (items.length === 0) {
    return writeParagraph(doc, empty, y, { size, italic: true, color: 110 });
  }

  for (const item of items) {
    const lines = doc.splitTextToSize(clean(item), CONTENT_WIDTH - 14) as string[];
    doc.setFont("helvetica", "normal");
    doc.setFontSize(size);
    doc.setTextColor(30);

    lines.forEach((line, index) => {
      y = ensureSpace(doc, y, LINE_HEIGHT);
      if (index === 0) {
        doc.text("-", MARGIN, y);
      }
      doc.text(line, MARGIN + 14, y);
      y += LINE_HEIGHT;
    });
    y += 2;
  }

  return y;
}

export function buildReportPdf({
  report,
  urlChecks,
  generatedAt = new Date(),
}: ReportPdfInput): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  let y = MARGIN;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(17);
  doc.text("Fraud Shield - Scam Analysis Report", MARGIN, y);
  y += 18;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(110);
  doc.text(`Generated ${generatedAt.toLocaleString("en-IN")}`, MARGIN, y);
  y += 24;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(17);
  doc.text(`Risk level: ${RISK_LABELS[report.riskLevel]}`, MARGIN, y);
  y += 18;

  y = writeHeading(doc, "Verdict", y);
  y = writeParagraph(doc, report.verdict, y, { size: 11 });
  y += 4;

  y = writeHeading(doc, "Scam category", y);
  y = writeParagraph(doc, report.scamCategory, y);
  y += 4;

  y = writeHeading(doc, "Red flags", y);
  y = writeBullets(doc, report.redFlags, y, "No specific red flags were identified.");
  y += 4;

  y = writeHeading(doc, "Evidence and explanation", y);
  y = writeParagraph(doc, report.evidence, y);
  y += 4;

  y = writeHeading(doc, "Suspicious requests and tactics", y);
  y = writeBullets(
    doc,
    report.suspiciousRequests,
    y,
    "No suspicious requests were identified.",
  );
  y += 4;

  y = writeHeading(doc, "Recommended actions", y);
  y = writeBullets(
    doc,
    report.recommendedActions,
    y,
    "No specific actions were identified.",
  );
  y += 4;

  y = writeHeading(doc, "Things to avoid", y);
  y = writeBullets(doc, report.thingsToAvoid, y, "No specific warnings were identified.");
  y += 4;

  y = writeHeading(doc, "Confidence and uncertainty", y);
  y = writeParagraph(
    doc,
    `${CONFIDENCE_LABELS[report.confidence.level]}. ${report.confidence.explanation}`,
    y,
  );
  y += 4;

  if (urlChecks.length > 0) {
    y = writeHeading(doc, "Link checks", y);
    y = writeParagraph(
      doc,
      "Structural checks of the address only. No website was visited and no reputation database was queried.",
      y,
      { size: 8.5, italic: true, color: 110 },
    );

    for (const check of urlChecks) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(40);
      const urlLines = doc.splitTextToSize(clean(check.url), CONTENT_WIDTH) as string[];
      for (const line of urlLines) {
        y = ensureSpace(doc, y, LINE_HEIGHT);
        doc.text(line, MARGIN, y);
        y += LINE_HEIGHT;
      }
      y = writeBullets(
        doc,
        check.signals.map((signal) => signal.label),
        y,
        "No structural red flags found in this address.",
        9.5,
      );
      y += 2;
    }
  }

  y = ensureSpace(doc, y, 40);
  y += 8;
  doc.setDrawColor(220);
  doc.line(MARGIN, y, PAGE_WIDTH - MARGIN, y);
  y += 14;
  writeParagraph(
    doc,
    "What this report does and does not cover: it explains risk using the submitted content and structural URL checks. It cannot prove that a message is a scam, does not visit links, and does not check domain reputation. If you are unsure, contact the organisation using an official phone number or website.",
    y,
    { size: 8, italic: true, color: 100 },
  );

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(130);
    doc.text(`Fraud Shield - Page ${page} of ${pageCount}`, MARGIN, PAGE_HEIGHT - 26);
  }

  return doc;
}

export function downloadReportPdf(input: ReportPdfInput): void {
  const generatedAt = input.generatedAt ?? new Date();
  const doc = buildReportPdf({ ...input, generatedAt });
  const date = generatedAt.toISOString().slice(0, 10);
  doc.save(`fraud-shield-report-${date}.pdf`);
}
