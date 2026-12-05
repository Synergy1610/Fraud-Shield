import type { ReactNode } from "react";
import { CircleCheck, CircleX, Info, TriangleAlert } from "lucide-react";
import type {
  ConfidenceLevel,
  Report,
  RiskLevel,
  UrlCheck,
} from "@/lib/schemas";
import { DownloadButton } from "./DownloadButton";
import { RiskBadge } from "./RiskBadge";

type ReportViewProps = {
  report: Report;
  urlChecks: UrlCheck[];
};

const RISK_BORDER: Record<RiskLevel, string> = {
  low: "risk-border-low",
  suspicious: "risk-border-suspicious",
  high: "risk-border-high",
};

const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h3 className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-muted">
      {children}
    </h3>
  );
}

function BulletList({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) {
    return <p className="mt-3 text-sm leading-6 text-muted">{empty}</p>;
  }

  return (
    <ul className="mt-3 space-y-2 text-sm leading-6">
      {items.map((item, index) => (
        <li key={`${index}-${item.slice(0, 24)}`} className="flex gap-2.5">
          <span
            className="mt-2 size-1.5 shrink-0 rounded-full bg-muted"
            aria-hidden="true"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ActionList({
  items,
  empty,
  variant,
}: {
  items: string[];
  empty: string;
  variant: "do" | "avoid";
}) {
  if (items.length === 0) {
    return <p className="mt-3 text-sm leading-6 text-muted">{empty}</p>;
  }

  const Icon = variant === "do" ? CircleCheck : CircleX;
  const color = variant === "do" ? "text-low" : "text-high";

  return (
    <ul className="mt-3 space-y-2.5 text-sm leading-6">
      {items.map((item, index) => (
        <li key={`${index}-${item.slice(0, 24)}`} className="flex gap-2.5">
          <Icon className={`mt-1 size-4 shrink-0 ${color}`} aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function ConfidenceMeter({ level }: { level: ConfidenceLevel }) {
  const filled = level === "high" ? 3 : level === "medium" ? 2 : 1;

  return (
    <>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-full ${
              index < filled ? "bg-accent" : "bg-rule"
            }`}
          />
        ))}
      </div>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
        {CONFIDENCE_LABELS[level]}
      </p>
    </>
  );
}

function LinkChecks({ urlChecks }: { urlChecks: UrlCheck[] }) {
  return (
    <>
      <p className="mt-3 text-xs leading-5 text-muted">
        Structural checks only. No website was visited and no reputation database
        was queried.
      </p>

      {urlChecks.length === 0 ? (
        <p className="mt-2 text-sm leading-6 text-muted">
          No links were found in this submission.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {urlChecks.map((check) => (
            <li key={check.url}>
              <p className="break-all font-mono text-xs text-ink">{check.url}</p>
              {check.signals.length > 0 ? (
                <ul className="mt-1.5 space-y-1">
                  {check.signals.map((signal) => (
                    <li
                      key={`${check.url}-${signal.code}`}
                      className="flex items-start gap-2 text-xs leading-5 text-muted"
                    >
                      <TriangleAlert
                        className="mt-0.5 size-3.5 shrink-0 text-suspicious"
                        aria-hidden="true"
                      />
                      {signal.label}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-xs leading-5 text-muted">
                  No structural red flags found in this address. This does not mean
                  the link is safe.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function ReportView({ report, urlChecks }: ReportViewProps) {
  return (
    <article
      aria-labelledby="report-heading"
      className="overflow-hidden rounded-lg border border-rule bg-surface"
    >
      <header className={`border-l-4 p-5 sm:p-6 ${RISK_BORDER[report.riskLevel]}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <RiskBadge level={report.riskLevel} />
            <h2
              id="report-heading"
              className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted"
            >
              Analysis report
            </h2>
          </div>
          <DownloadButton report={report} urlChecks={urlChecks} />
        </div>

        <p className="mt-4 font-serif text-2xl leading-snug text-ink sm:text-[1.75rem]">
          {report.verdict}
        </p>
        <p className="mt-3 text-sm text-muted">
          <span className="font-medium text-ink">Likely category:</span>{" "}
          {report.scamCategory}
        </p>
      </header>

      <div className="grid border-t border-rule md:grid-cols-2">
        <section className="border-b border-rule p-5 md:border-b-0 md:border-r">
          <SectionTitle>What we observed</SectionTitle>
          <BulletList
            items={report.redFlags}
            empty="No specific red flags were identified."
          />
        </section>
        <section className="p-5">
          <SectionTitle>Why it matters</SectionTitle>
          <p className="mt-3 text-sm leading-6">{report.evidence}</p>
        </section>
      </div>

      <section className="border-t border-rule p-5">
        <SectionTitle>Suspicious requests and tactics</SectionTitle>
        <BulletList
          items={report.suspiciousRequests}
          empty="No suspicious requests were identified."
        />
      </section>

      <div className="grid border-t border-rule md:grid-cols-2">
        <section className="border-b border-rule p-5 md:border-b-0 md:border-r">
          <SectionTitle>What to do now</SectionTitle>
          <ActionList
            items={report.recommendedActions}
            empty="No specific actions were identified."
            variant="do"
          />
        </section>
        <section className="p-5">
          <SectionTitle>Avoid</SectionTitle>
          <ActionList
            items={report.thingsToAvoid}
            empty="No specific warnings were identified."
            variant="avoid"
          />
        </section>
      </div>

      <div className="grid border-t border-rule md:grid-cols-2">
        <section className="border-b border-rule p-5 md:border-b-0 md:border-r">
          <SectionTitle>Confidence and uncertainty</SectionTitle>
          <ConfidenceMeter level={report.confidence.level} />
          <p className="mt-3 text-sm leading-6">{report.confidence.explanation}</p>
        </section>
        <section className="p-5">
          <SectionTitle>Link checks</SectionTitle>
          <LinkChecks urlChecks={urlChecks} />
        </section>
      </div>

      <footer className="border-t border-rule bg-surface-2 p-5 text-xs leading-5 text-muted">
        <p className="flex items-start gap-2">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          This report explains risk from the submitted content and structural URL
          checks. It cannot prove a message is a scam. No website was visited and
          no domain reputation was checked.
        </p>
      </footer>
    </article>
  );
}
