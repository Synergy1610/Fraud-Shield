import type { LucideIcon } from "lucide-react";
import { ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import type { RiskLevel } from "@/lib/schemas";

const STYLES: Record<
  RiskLevel,
  { label: string; className: string; Icon: LucideIcon }
> = {
  low: { label: "Low risk", className: "risk-low", Icon: ShieldCheck },
  suspicious: {
    label: "Suspicious",
    className: "risk-suspicious",
    Icon: TriangleAlert,
  },
  high: { label: "High risk", className: "risk-high", Icon: ShieldAlert },
};

export function RiskBadge({ level }: { level: RiskLevel }) {
  const { label, className, Icon } = STYLES[level];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.12em] ${className}`}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}
