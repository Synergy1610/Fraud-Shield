import type { RiskLevel } from "@/lib/schemas";

const STYLES: Record<RiskLevel, { label: string; className: string }> = {
  low: {
    label: "Low risk",
    className:
      "bg-emerald-100 text-emerald-900 ring-emerald-300 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-800",
  },
  suspicious: {
    label: "Suspicious",
    className:
      "bg-amber-100 text-amber-900 ring-amber-300 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-800",
  },
  high: {
    label: "High risk",
    className:
      "bg-red-100 text-red-900 ring-red-300 dark:bg-red-950 dark:text-red-200 dark:ring-red-800",
  },
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  const style = STYLES[level];

  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ring-1 ring-inset ${style.className}`}
    >
      {style.label}
    </span>
  );
}
