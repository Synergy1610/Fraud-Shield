"use client";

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
      className="inline-flex items-center justify-center rounded-xl border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 transition-colors hover:border-emerald-500 hover:text-emerald-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-emerald-500 dark:hover:text-emerald-300"
    >
      Download PDF
    </button>
  );
}
