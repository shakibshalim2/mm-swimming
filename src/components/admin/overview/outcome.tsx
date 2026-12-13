import type { Overview } from "@/lib/overview/data";
import { makeT, type AdminLang } from "@/lib/admin-i18n";
import { Card } from "../ui";
import { GROUP_META, numIn, pct } from "./meta";

const PARTS = ["delivered", "running", "cancelled", "returned"] as const;

/** Donut: where this period's orders ended up. */
export function OutcomeDonut({ o, label, lang }: { o: Overview; label: string; lang: AdminLang }) {
  const t = makeT(lang);
  const num = numIn(lang);
  const total = o.tally.total.count;
  let at = 0;
  const stops = PARTS.map((k) => {
    const share = total ? (o.tally[k].count / total) * 100 : 0;
    const seg = `${GROUP_META[k].color} ${at}% ${at + share}%`;
    at += share;
    return seg;
  });
  const bg = total ? `conic-gradient(${stops.join(", ")})` : "conic-gradient(var(--muted) 0 100%)";
  const bars: [string, number, string][] = [
    [t("Delivery success", "ডেলিভারি সফলতা"), o.rates.success, "#059669"],
    [t("Cancel rate", "বাতিলের হার"), o.rates.cancel, "#e11d48"],
  ];

  return (
    <Card className="p-4 md:p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold text-ocean-deep">{t("Where orders ended up", "অর্ডারের ফলাফল")}</h2>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
      <div className="flex flex-col items-center gap-6 sm:flex-row lg:flex-col 2xl:flex-row">
        <div className="relative grid size-44 shrink-0 place-items-center rounded-full" style={{ background: bg }} role="img" aria-label={t(`${total} orders in total`, `মোট ${total} অর্ডার`)}>
          <div className="grid size-28 place-items-center rounded-full bg-card text-center">
            <div>
              <p className="font-display text-3xl font-bold text-ocean-deep">{num(total)}</p>
              <p className="text-xs text-muted-foreground">{t("Total orders", "মোট অর্ডার")}</p>
            </div>
          </div>
        </div>
        <ul className="w-full space-y-2.5">
          {PARTS.map((k) => (
            <li key={k} className="flex items-center gap-3 text-sm">
              <span className="size-3 rounded-sm" style={{ background: GROUP_META[k].color }} aria-hidden="true" />
              <span className="flex-1 font-semibold">{GROUP_META[k].label[lang]}</span>
              <span className="text-muted-foreground">{pct(total ? (o.tally[k].count / total) * 100 : 0)}</span>
              <span className="w-10 text-right font-bold">{num(o.tally[k].count)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-5 space-y-3 border-t pt-4">
        {bars.map(([l, v, c]) => (
          <div key={l} className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 text-sm">
            <span className="font-semibold">{l}</span>
            <span className="h-2 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full" style={{ width: `${v}%`, background: c }} />
            </span>
            <span className="text-right font-bold" style={{ color: c }}>
              {pct(v)}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
