import { RISK_META, type Risk } from "@/lib/risk";
import { cn } from "@/lib/utils";

export function RiskBadge({ risk }: { risk: Risk }) {
  const m = RISK_META[risk.level];
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset", m.badge)}>
      <span className={cn("size-2 rounded-full", m.dot)} aria-hidden="true" />
      {m.label}
      {risk.score !== null && <span className="opacity-75">· {risk.score}</span>}
    </span>
  );
}
