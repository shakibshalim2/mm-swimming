import { History } from "lucide-react";
import type { T } from "@/lib/admin-i18n";
import { formatDateTime } from "@/lib/format";
import { Card, StatusBadge, type OrderStatusValue } from "../ui";

type Step = { id: number; status: OrderStatusValue; by: string | null; note: string | null; createdAt: Date };

/** Every status the order went through, newest first. */
export function OrderTimeline({ steps, t }: { steps: Step[]; t: T }) {
  return (
    <Card className="p-4">
      <h2 className="mb-3 flex items-center gap-2 font-bold text-ocean-deep">
        <History className="size-4 text-ocean" /> {t("Order timeline", "অর্ডারের ধাপ")}
      </h2>
      {steps.length === 0 ? (
        <p className="font-bangla text-sm text-muted-foreground">{t("No steps recorded yet.", "এখনো কোনো ধাপ লেখা হয়নি।")}</p>
      ) : (
        <ol className="relative space-y-4 border-l-2 border-border pl-4">
          {steps.map((s, i) => (
            <li key={s.id} className="relative">
              <span className={i === 0 ? "absolute top-1 -left-[1.4rem] size-3 rounded-full bg-ocean ring-4 ring-shallow" : "absolute top-1 -left-[1.35rem] size-2.5 rounded-full bg-border"} aria-hidden />
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={s.status} />
                <span className="text-xs text-muted-foreground">{formatDateTime(s.createdAt)}</span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("by", "করেছেন")} <span className="font-semibold text-foreground">{s.by ?? "—"}</span>
              </p>
              {s.note && <p className="mt-1 rounded-md bg-muted px-2 py-1 font-bangla text-xs">{s.note}</p>}
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
