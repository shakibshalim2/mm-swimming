/** Date ranges for Admin → Order Overview. Days start at midnight Bangladesh time (UTC+6, no DST). */
const DHAKA_OFFSET = 6 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export const RANGE_PRESETS = [
  { key: "today", label: { en: "Today", bn: "আজ" } },
  { key: "yesterday", label: { en: "Yesterday", bn: "গতকাল" } },
  { key: "7d", label: { en: "Last 7 days", bn: "শেষ ৭ দিন" } },
  { key: "30d", label: { en: "Last 30 days", bn: "শেষ ৩০ দিন" } },
  { key: "month", label: { en: "This month", bn: "এই মাস" } },
  { key: "all", label: { en: "All time", bn: "সব সময়" } },
] as const;

export type RangeKey = (typeof RANGE_PRESETS)[number]["key"] | "custom";
export type DateRange = { key: RangeKey; from: Date | null; to: Date; label: string; fromInput: string; toInput: string };

/** Midnight (Dhaka) of the day containing `d`, as a real instant. */
function dhakaMidnight(d: Date): Date {
  const local = d.getTime() + DHAKA_OFFSET;
  return new Date(local - (local % DAY) - DHAKA_OFFSET);
}

/** yyyy-mm-dd of the Dhaka calendar day containing `d`. */
export function dhakaDateInput(d: Date): string {
  return new Date(d.getTime() + DHAKA_OFFSET).toISOString().slice(0, 10);
}

function parseInputDate(v: string | undefined): Date | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const t = Date.parse(`${v}T00:00:00Z`);
  return Number.isNaN(t) ? null : new Date(t - DHAKA_OFFSET);
}

const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
const show = (from: Date | null, to: Date, lang: "bn" | "en") => {
  if (!from) return lang === "en" ? "From the start until today" : "শুরু থেকে আজ পর্যন্ত";
  const last = new Date(to.getTime() - 1);
  return dhakaDateInput(from) === dhakaDateInput(last) ? fmt.format(from) : `${fmt.format(from)} – ${fmt.format(last)}`;
};

/** Reads ?range=…&from=…&to=… (to is inclusive). Defaults to today. */
export function parseRange(sp: Record<string, string | string[] | undefined>, lang: "bn" | "en" = "bn", now = new Date()): DateRange {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : (sp[k] as string | undefined));
  const today = dhakaMidnight(now);
  const tomorrow = new Date(today.getTime() + DAY);
  const key = (one("range") ?? "today") as RangeKey;
  let from: Date | null = today;
  let to = tomorrow;

  if (key === "yesterday") [from, to] = [new Date(today.getTime() - DAY), today];
  else if (key === "7d") from = new Date(today.getTime() - 6 * DAY);
  else if (key === "30d") from = new Date(today.getTime() - 29 * DAY);
  else if (key === "month") {
    const ymd = dhakaDateInput(now);
    from = parseInputDate(`${ymd.slice(0, 8)}01`);
  } else if (key === "all") from = null;
  else if (key === "custom") {
    const f = parseInputDate(one("from"));
    const t = parseInputDate(one("to"));
    if (f && t && f <= t) [from, to] = [f, new Date(t.getTime() + DAY)];
    else if (f) [from, to] = [f, tomorrow];
  }

  const valid = key === "custom" || RANGE_PRESETS.some((p) => p.key === key) ? key : "today";
  return { key: valid, from, to, label: show(from, to, lang), fromInput: from ? dhakaDateInput(from) : "", toInput: dhakaDateInput(new Date(to.getTime() - 1)) };
}

/** Greeting for the current Dhaka hour. */
export function greeting(lang: "bn" | "en" = "bn", now = new Date()): string {
  const h = new Date(now.getTime() + DHAKA_OFFSET).getUTCHours();
  const en = lang === "en";
  if (h < 5) return en ? "Good night" : "শুভ রাত্রি";
  if (h < 12) return en ? "Good morning" : "শুভ সকাল";
  if (h < 16) return en ? "Good afternoon" : "শুভ দুপুর";
  if (h < 18) return en ? "Good afternoon" : "শুভ বিকেল";
  if (h < 21) return en ? "Good evening" : "শুভ সন্ধ্যা";
  return en ? "Good night" : "শুভ রাত্রি";
}

export const DAY_MS = DAY;
export { dhakaMidnight };

/** The moment `n` days before now (kept out of render bodies for the react-hooks purity rule). */
export const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
/** Milliseconds elapsed since `d`. */
export const msSince = (d: Date) => Date.now() - d.getTime();
