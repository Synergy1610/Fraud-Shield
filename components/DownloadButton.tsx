"use client";

import { Download } from "lucide-react";
import { downloadReportPdf } from "@/lib/pdf";
import type { Report, UrlCheck } from "@/lib/schemas";

type DownloadButtonProps = {
  report: Report;
  urlChecks: UrlCheck[];
};

export function DownloadButton({ report, urlChecks }: DownloadButtonProps) {
  return (
    <button
      type="button"
      onClick={() => downloadReportPdf({ report, urlChecks })}
      className="inline-flex min-h-9 items-center gap-2 rounded-md border border-rule bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
    >
      <Download className="size-3.5" aria-hidden="true" />
      Download PDF
    </button>
  );
}
