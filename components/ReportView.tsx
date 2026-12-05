import type { ReactNode } from "react";
import type { ConfidenceLevel, Report, UrlCheck } from "@/lib/schemas";
import { DownloadButton } from "./DownloadButton";
import { RiskBadge } from "./RiskBadge";

type ReportViewProps = {
  report: Report;
  urlChecks: UrlCheck[];
};

const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  low: "Low confidence",
  medium: "Medium confidence",
  high: "High confidence",
};

function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {title}
      </h3>
      <div className="text-sm leading-6 text-zinc-800 dark:text-zinc-200">{children}</div>
    </section>
  );
}

function BulletList({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) {
    return <p className="text-zinc-500 dark:text-zinc-400">{empty}</p>;
  }

  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5">
      {items.map((item, index) => (
        <li key={`${index}-${item.slice(0, 24)}`}>{item}</li>
      ))}
    </ul>
  );
}

export function ReportView({ report, urlChecks }: ReportViewProps) {
  return (
    <article
      aria-labelledby="report-heading"
      className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 sm:p-6 dark:border-zinc-800 dark:bg-zinc-950"
    >
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <RiskBadge level={report.riskLevel} />
            <h2
              id="report-heading"
              className="text-lg font-semibold text-zinc-950 dark:text-zinc-50"
            >
              Analysis report
            </h2>
          </div>
          <DownloadButton report={report} urlChecks={urlChecks} />
        </div>
        <p className="text-xl font-medium leading-8 text-zinc-900 dark:text-zinc-100">
          {report.verdict}
        </p>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            Likely category:
          </span>{" "}
          {report.scamCategory}
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="Red flags">
          <BulletList items={report.redFlags} empty="No specific red flags were identified." />
        </Section>
        <Section title="Suspicious requests and tactics">
          <BulletList
            items={report.suspiciousRequests}
            empty="No suspicious requests were identified."
          />
        </Section>
      </div>

      <Section title="Evidence and explanation">
        <p>{report.evidence}</p>
      </Section>

      <div className="grid gap-4 md:grid-cols-2">
        <Section title="Recommended actions">
          <BulletList
            items={report.recommendedActions}
            empty="No specific actions were identified."
          />
        </Section>
        <Section title="Things to avoid">
          <BulletList
            items={report.thingsToAvoid}
            empty="No specific warnings were identified."
          />
        </Section>
      </div>

      <Section title="Confidence and uncertainty">
        <p className="mb-2 inline-flex rounded-full bg-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
          {CONFIDENCE_LABELS[report.confidence.level]}
        </p>
        <p>{report.confidence.explanation}</p>
      </Section>

      {urlChecks.length > 0 ? (
        <Section title="Link checks">
          <p className="mb-3 text-xs text-zinc-500 dark:text-zinc-400">
            Structural checks of the address only. No website was visited and no
            reputation database was queried.
          </p>
          <ul className="flex flex-col gap-3">
            {urlChecks.map((check) => (
              <li key={check.url} className="flex flex-col gap-1.5">
                <code className="break-all rounded bg-zinc-100 px-2 py-1 text-xs text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                  {check.url}
                </code>
                {check.signals.length > 0 ? (
                  <ul className="flex list-disc flex-col gap-1 pl-5">
                    {check.signals.map((signal) => (
                      <li key={`${check.url}-${signal.code}`}>{signal.label}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-zinc-500 dark:text-zinc-400">
                    No structural red flags found in this address.
                  </p>
                )}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </article>
  );
}
