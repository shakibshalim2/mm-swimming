import Link from "next/link";
import { CircleDollarSign, Eye, Megaphone, MessageCircle, MousePointerClick, ShoppingCart } from "lucide-react";
import type { AdsLevel, AdsReport } from "@/lib/meta-ads";
import { makeT, type AdminLang, type Bi } from "@/lib/admin-i18n";
import { cn } from "@/lib/utils";
import { numIn } from "../overview/meta";
import { Card } from "../ui";

export const LEVELS: { key: AdsLevel; label: string; noun: Bi }[] = [
  { key: "campaign", label: "Campaign", noun: { en: "campaigns", bn: "ক্যাম্পেইন" } },
  { key: "adset", label: "Ad Set", noun: { en: "ad sets", bn: "অ্যাড সেট" } },
  { key: "ad", label: "Ads", noun: { en: "ads", bn: "অ্যাড" } },
];

const num = (n: number) => Math.round(n).toLocaleString("en-IN");

/** Formats spend in the account currency, with ৳ when the account bills in dollars and a rate is set. */
function moneyOf(r: AdsReport) {
  const usd = r.account.currency === "USD";
  const sym = usd ? "$" : r.account.currency === "BDT" ? "৳ " : `${r.account.currency} `;
  const main = (n: number) => `${sym}${n.toLocaleString("en-IN", { minimumFractionDigits: usd ? 2 : 0, maximumFractionDigits: usd ? 2 : 0 })}`;
  const bdt = (n: number) => (usd && r.usdToBdt ? `৳ ${num(n * r.usdToBdt)}` : r.account.currency === "BDT" ? `৳ ${num(n)}` : null);
  return { main, bdt, usd };
}

const STATUS: Record<string, { label: string | Bi; cls: string }> = {
  ACTIVE: { label: "Active", cls: "bg-emerald-50 text-emerald-700" },
  PAUSED: { label: "Paused", cls: "bg-amber-50 text-amber-700" },
  CAMPAIGN_PAUSED: { label: "Campaign paused", cls: "bg-amber-50 text-amber-700" },
  ADSET_PAUSED: { label: "Ad set paused", cls: "bg-amber-50 text-amber-700" },
  ARCHIVED: { label: "Archived", cls: "bg-slate-100 text-slate-600" },
  DELETED: { label: "Deleted", cls: "bg-slate-100 text-slate-600" },
  WITH_ISSUES: { label: { en: "Has issues", bn: "সমস্যা আছে" }, cls: "bg-rose-50 text-rose-700" },
  DISAPPROVED: { label: "Disapproved", cls: "bg-rose-50 text-rose-700" },
  PENDING_REVIEW: { label: { en: "In review", bn: "Review চলছে" }, cls: "bg-sky-50 text-sky-700" },
};
const statusOf = (s: string, lang: AdminLang) => {
  const st = STATUS[s] ?? { label: s.replace(/_/g, " ").toLowerCase(), cls: "bg-slate-100 text-slate-600" };
  return { cls: st.cls, label: typeof st.label === "string" ? st.label : st.label[lang] };
};

export function LevelTabs({ level, href }: { level: AdsLevel; href: (l: AdsLevel) => string }) {
  return (
    <nav aria-label="Level" className="inline-flex rounded-full bg-card p-1 ring-1 ring-border">
      {LEVELS.map((l) => (
        <Link
          key={l.key}
          href={href(l.key)}
          className={cn("rounded-full px-4 py-1.5 text-sm font-semibold", level === l.key ? "bg-ocean text-white" : "text-ocean-deep hover:bg-shallow")}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}

export function AdsSummary({ r, level, lang }: { r: AdsReport; level: AdsLevel; lang: AdminLang }) {
  const L = makeT(lang);
  const bn = numIn(lang);
  const m = moneyOf(r);
  const t = r.rows.reduce(
    (a, x) => ({ spend: a.spend + x.spend, imp: a.imp + x.impressions, clicks: a.clicks + x.clicks, buy: a.buy + x.purchases, msg: a.msg + x.messages }),
    { spend: 0, imp: 0, clicks: 0, buy: 0, msg: 0 },
  );
  const noun = LEVELS.find((l) => l.key === level)!.noun[lang];
  const active = r.rows.filter((x) => x.status === "ACTIVE").length;
  const cards = [
    { label: L("Total spend", "মোট খরচ"), value: m.main(t.spend), sub: m.bdt(t.spend) ? `≈ ${m.bdt(t.spend)}` : "", icon: CircleDollarSign, tone: "bg-rose-50 text-rose-600" },
    { label: L(`Active ${noun}`, `চালু ${noun}`), value: L(bn(active), `${bn(active)} টি`), sub: L(`out of ${bn(r.rows.length)}`, `মোট ${bn(r.rows.length)} টির মধ্যে`), icon: Megaphone, tone: "bg-emerald-50 text-emerald-600" },
    { label: "Impressions", value: num(t.imp), sub: L("How many times the ads were shown", "কতবার বিজ্ঞাপন দেখানো হয়েছে"), icon: Eye, tone: "bg-sky-50 text-sky-600" },
    { label: "Clicks", value: num(t.clicks), sub: t.clicks ? L(`${m.main(t.spend / t.clicks)} per click`, `প্রতি ক্লিক ${m.main(t.spend / t.clicks)}`) : "", icon: MousePointerClick, tone: "bg-violet-50 text-violet-600" },
    { label: "Purchase", value: L(num(t.buy), `${num(t.buy)} টি`), sub: t.buy ? L(`${m.main(t.spend / t.buy)} per purchase`, `প্রতি purchase ${m.main(t.spend / t.buy)}`) : L("Shows once the Pixel records purchases", "Pixel-এ purchase ধরা পড়লে দেখাবে"), icon: ShoppingCart, tone: "bg-emerald-50 text-emerald-600" },
    { label: L("Messages started", "মেসেজ শুরু"), value: L(num(t.msg), `${num(t.msg)} টি`), sub: L("Messenger/WhatsApp chats", "Messenger/WhatsApp কথোপকথন"), icon: MessageCircle, tone: "bg-amber-50 text-amber-600" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3 2xl:grid-cols-6">
      {cards.map((c) => (
        <li key={c.label} className="rounded-2xl bg-card p-4 ring-1 ring-border/70 md:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-muted-foreground">{c.label}</p>
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", c.tone)}>
              <c.icon className="size-[18px]" />
            </span>
          </div>
          <p className="font-display mt-2 text-2xl font-bold break-words text-ocean-deep md:text-3xl">{c.value}</p>
          {c.sub && <p className="mt-0.5 font-bangla text-xs text-muted-foreground md:text-sm">{c.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

/** One row per campaign / ad set / ad. Phones: cards; large screens: table. */
export function AdsTable({ r, level, lang }: { r: AdsReport; level: AdsLevel; lang: AdminLang }) {
  const L = makeT(lang);
  const m = moneyOf(r);
  const label = LEVELS.find((l) => l.key === level)!.label;
  const cols = "md:grid-cols-[2.4fr_1fr_0.9fr_0.9fr_1fr_0.8fr_0.7fr_0.7fr_0.8fr]";
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-1 border-b px-4 py-4 md:flex-row md:items-baseline md:justify-between md:px-5">
        <h2 className="text-lg font-bold text-ocean-deep">{L(`Spend by ${label}`, `${label} ধরে খরচ`)}</h2>
        <p className="font-bangla text-sm text-muted-foreground">
          {L(
            "Sorted by spend. Data comes straight from Meta (refreshed every 5 minutes); new campaigns appear by themselves.",
            "খরচ অনুযায়ী সাজানো। ডেটা সরাসরি Meta থেকে (৫ মিনিট পর পর নতুন)। নতুন ক্যাম্পেইন চালু করলে নিজে থেকেই আসবে।",
          )}
        </p>
      </div>
      <div className={cn("hidden gap-3 border-b bg-muted/40 px-5 py-2 text-right text-xs font-semibold text-muted-foreground md:grid", cols)}>
        <span className="text-left">{L("Name", "নাম")}</span>
        <span className="text-left">{L("Status", "অবস্থা")}</span>
        <span>{L("Spend", "খরচ")}</span>
        <span>{L("Spend (৳)", "খরচ (৳)")}</span>
        <span>Impressions</span>
        <span>Clicks</span>
        <span>Purchase</span>
        <span>Message</span>
        <span>{L("Cost/result", "খরচ/ফল")}</span>
      </div>
      {r.rows.length === 0 ? (
        <p className="px-5 py-6 font-bangla text-muted-foreground">{L(`No ${label} in this account yet.`, `এই account-এ এখনো কোনো ${label} নেই।`)}</p>
      ) : (
        <ul className="divide-y">
          {r.rows.map((x) => {
            const st = statusOf(x.status, lang);
            const results = x.purchases + x.messages;
            return (
              <li key={x.id} className={cn("grid grid-cols-2 gap-x-3 gap-y-1.5 px-4 py-3 text-sm md:items-center md:px-5 md:text-right", cols, !x.spend && "text-muted-foreground")}>
                <span className="col-span-2 font-semibold text-ocean-deep md:col-span-1 md:text-left">{x.name}</span>
                <span className="md:text-left">
                  <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold", st.cls)}>{st.label}</span>
                </span>
                <span className="text-right font-bold text-foreground">{m.main(x.spend)}</span>
                <Cell l={L("Spend (৳)", "খরচ (৳)")} v={m.bdt(x.spend) ?? "—"} />
                <Cell l="Impressions" v={num(x.impressions)} />
                <Cell l="Clicks" v={num(x.clicks)} />
                <Cell l="Purchase" v={x.purchases ? num(x.purchases) : "—"} />
                <Cell l="Message" v={x.messages ? num(x.messages) : "—"} />
                <Cell l={L("Cost/result", "খরচ/ফল")} v={results ? m.main(x.spend / results) : "—"} />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** Label shown only on phones (the table header labels it on large screens). */
function Cell({ l, v }: { l: string; v: string }) {
  return (
    <span className="flex justify-between gap-2 md:block">
      <span className="text-xs text-muted-foreground md:hidden">{l}</span>
      <span>{v}</span>
    </span>
  );
}
