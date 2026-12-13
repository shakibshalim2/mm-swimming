import Link from "next/link";
import { CalendarDays } from "lucide-react";
import { GROUPS, type Group, type Overview } from "@/lib/overview/data";
import { RANGE_PRESETS, type DateRange } from "@/lib/overview/range";
import { makeT, type AdminLang } from "@/lib/admin-i18n";
import { cn } from "@/lib/utils";
import { GROUP_META, money, numIn, pct } from "./meta";

/** Big blue summary at the top. */
export function Banner({ hello, name, range, o, lang }: { hello: string; name: string; range: DateRange; o: Overview; lang: AdminLang }) {
  const t = makeT(lang);
  const num = numIn(lang);
  const stats = [
    { value: num(o.tally.total.count), label: t("Total orders", "মোট অর্ডার") },
    { value: money(o.tally.total.amount), label: t("Amount", "টাকার অঙ্ক") },
    { value: pct(o.rates.success), label: t("Delivery success", "ডেলিভারি সফলতা") },
  ];
  return (
    <section className="bg-water relative isolate overflow-hidden rounded-3xl p-5 text-white shadow-lg shadow-ocean/20 md:p-7">
      <div className="caustics" aria-hidden="true" />
      <div className="relative flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <p className="font-display text-2xl font-bold md:text-3xl">
            {hello}, {name}!
          </p>
          <p className="mt-1 font-bangla text-white/90">
            {range.label}:{" "}
            {lang === "en" ? (
              <>
                <strong>{num(o.tally.total.count)}</strong> orders in total.
              </>
            ) : (
              <>
                মোট <strong>{num(o.tally.total.count)} টি</strong> অর্ডার এসেছে।
              </>
            )}
          </p>
        </div>
        <dl className="grid grid-cols-3 divide-x divide-white/25 rounded-2xl bg-white/10 py-3 backdrop-blur-sm">
          {stats.map((s) => (
            <div key={s.label} className="px-3 text-center md:px-6">
              <dd className="text-lg font-bold whitespace-nowrap md:text-2xl">{s.value}</dd>
              <dt className="mt-0.5 text-xs text-white/85 md:text-sm">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/** Today / yesterday / … / custom dates. Phones: one scrollable row. */
export function RangeTabs({ range, lang, base = "/admin/overview", keep = {} }: { range: DateRange; lang: AdminLang; base?: string; keep?: Record<string, string> }) {
  const t = makeT(lang);
  const qs = (extra: Record<string, string>) => `${base}?${new URLSearchParams({ ...keep, ...extra })}`;
  const pill = (active: boolean) =>
    cn(
      "shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors",
      active ? "bg-ocean text-white shadow-md shadow-ocean/25" : "bg-card text-ocean-deep ring-1 ring-border hover:ring-ocean/40",
    );
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label={t("Period", "সময়")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
        {RANGE_PRESETS.map((p) => (
          <Link key={p.key} href={qs({ range: p.key })} className={pill(range.key === p.key)} aria-current={range.key === p.key ? "true" : undefined}>
            {p.label[lang]}
          </Link>
        ))}
        <details className="group relative shrink-0">
          <summary className={cn(pill(range.key === "custom"), "flex cursor-pointer list-none items-center gap-1.5 [&::-webkit-details-marker]:hidden")}>
            <CalendarDays className="size-4" /> {t("Custom", "নিজের তারিখ")}
          </summary>
          <form
            action={base}
            className="fixed inset-x-4 top-1/3 z-40 space-y-3 rounded-2xl bg-popover p-4 shadow-2xl ring-1 ring-border sm:absolute sm:inset-x-auto sm:top-full sm:left-0 sm:mt-2 sm:w-72"
          >
            <input type="hidden" name="range" value="custom" />
            {Object.entries(keep).map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <label className="block text-sm font-semibold">
              {t("From", "শুরুর তারিখ")}
              <input type="date" name="from" defaultValue={range.fromInput} required className="mt-1 h-10 w-full rounded-lg border px-3" />
            </label>
            <label className="block text-sm font-semibold">
              {t("To", "শেষ তারিখ")}
              <input type="date" name="to" defaultValue={range.toInput} required className="mt-1 h-10 w-full rounded-lg border px-3" />
            </label>
            <button className="h-10 w-full rounded-lg bg-ocean font-semibold text-white">{t("Show", "দেখুন")}</button>
          </form>
        </details>
      </nav>
      <p className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
        <CalendarDays className="size-4" /> {range.label}
      </p>
    </div>
  );
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(1, ...data);
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${28 - (v / max) * 24}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" className="h-8 w-24" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** One card per order group, with a 14-day trend line. */
export function GroupCards({ o, lang }: { o: Overview; lang: AdminLang }) {
  const num = numIn(lang);
  return (
    <ul className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3 2xl:grid-cols-6">
      {GROUPS.map((g: Group) => {
        const m = GROUP_META[g];
        const Icon = m.icon;
        return (
          <li key={g} className="rounded-2xl bg-card p-4 ring-1 ring-border/70 md:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-muted-foreground">{m.label[lang]}</p>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", m.soft)}>
                <Icon className="size-[18px]" />
              </span>
            </div>
            <p className="font-display mt-2 text-3xl font-bold text-ocean-deep md:text-4xl">{num(o.tally[g].count)}{lang === "bn" ? " টি" : ""}</p>
            <div className="mt-1 flex items-end justify-between gap-2">
              <p className="text-sm font-semibold text-muted-foreground">{money(o.tally[g].amount)}</p>
              <Sparkline data={o.series[g]} color={m.color} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Success / cancel / return rates. */
export function RateCards({ o, lang }: { o: Overview; lang: AdminLang }) {
  const t = makeT(lang);
  const num = numIn(lang);
  const items = [
    { label: t("Delivery success", "ডেলিভারি সফলতা"), value: pct(o.rates.success), note: t("Of finished orders, how many were delivered", "শেষ হওয়া অর্ডারের মধ্যে কতগুলো ডেলিভারি হয়েছে"), tone: "text-emerald-700" },
    { label: t("Cancel rate", "বাতিলের হার"), value: pct(o.rates.cancel), note: t("Of finished orders, how many were cancelled", "শেষ হওয়া অর্ডারের মধ্যে কতগুলো বাতিল"), tone: "text-rose-700" },
    { label: t("Return rate", "ফেরতের হার"), value: pct(o.rates.return), note: t("Of finished orders, how many came back", "শেষ হওয়া অর্ডারের মধ্যে কতগুলো ফেরত"), tone: "text-violet-700" },
    { label: t("Finished orders", "শেষ হওয়া অর্ডার"), value: t(num(o.rates.resolved), `${num(o.rates.resolved)} টি`), note: t("Delivered + cancelled + returned", "ডেলিভারি + বাতিল + ফেরত"), tone: "text-ocean-deep" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      {items.map((r) => (
        <li key={r.label} className="rounded-2xl bg-card p-4 ring-1 ring-border/70 md:p-5">
          <p className="text-sm font-semibold text-muted-foreground">{r.label}</p>
          <p className={cn("font-display mt-1 text-2xl font-bold md:text-3xl", r.tone)}>{r.value}</p>
          <p className="mt-1 font-bangla text-xs text-muted-foreground md:text-sm">{r.note}</p>
        </li>
      ))}
    </ul>
  );
}
