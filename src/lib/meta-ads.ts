import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import { decryptSecret } from "@/lib/secrets";

/** Meta Marketing API (Facebook/Instagram ads). Keys come from Admin → Meta Ads, never from env. */
const GRAPH = "https://graph.facebook.com/v26.0";
export const META_TAG = "meta-ads";

export type AdsLevel = "campaign" | "adset" | "ad";
export type AdsConfig = { token: string; accountId: string; usdToBdt: number | null };

export async function getAdsConfig(): Promise<AdsConfig | null> {
  const s = await prisma.siteSetting.findUnique({ where: { id: 1 }, select: { metaAdsTokenEnc: true, metaAdAccountId: true, usdToBdt: true } });
  const token = decryptSecret(s?.metaAdsTokenEnc);
  if (!token || !s?.metaAdAccountId) return null;
  return { token, accountId: s.metaAdAccountId, usdToBdt: s.usdToBdt ?? null };
}

export class MetaError extends Error {}

/** Meta's error codes in plain Bangla. */
function explain(e: { code?: number; error_subcode?: number; message?: string }): string {
  if (e.code === 190) return "Access token এর মেয়াদ শেষ বা ভুল। নতুন token বসান।";
  if (e.code === 100) return "Ad Account ID ভুল, অথবা এই token দিয়ে এই account দেখা যায় না।";
  if (e.code === 10 || e.code === 200 || e.code === 294) return "Token-এ ads_read permission নেই। ads_read দিয়ে নতুন token বানান।";
  if (e.code === 4 || e.code === 17 || e.code === 613 || e.code === 80004) return "Meta এখন অনেক বেশি request পাচ্ছে। কয়েক মিনিট পরে আবার দেখুন।";
  return `Meta থেকে ডেটা আনা যায়নি${e.message ? `: ${e.message}` : ""}`;
}

async function graph<T>(token: string, path: string, params: Record<string, string> = {}): Promise<T> {
  const url = path.startsWith("https://") ? path : `${GRAPH}/${path}?${new URLSearchParams(params)}`;
  let res: Response;
  try {
    // Token in the header, so it never ends up in URLs or logs
    res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000), cache: "no-store" });
  } catch {
    throw new MetaError("Meta-এ সংযোগ করা যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।");
  }
  const json = (await res.json().catch(() => ({}))) as T & { error?: { code?: number; message?: string } };
  if (!res.ok || json.error) throw new MetaError(explain(json.error ?? {}));
  return json;
}

/** Follows "next" pages (up to 10) of a list response. */
async function all<T>(token: string, path: string, params: Record<string, string>): Promise<T[]> {
  const out: T[] = [];
  let page = await graph<{ data: T[]; paging?: { next?: string } }>(token, path, params);
  for (let i = 0; ; i++) {
    out.push(...page.data);
    if (!page.paging?.next || i >= 9) break;
    page = await graph(token, page.paging.next);
  }
  return out;
}

export type AdsRow = {
  id: string;
  name: string;
  status: string;
  spend: number;
  impressions: number;
  clicks: number;
  purchases: number;
  messages: number;
};

type Insight = { spend?: string; impressions?: string; clicks?: string; actions?: { action_type: string; value: string }[] } & Record<string, unknown>;

const PURCHASE_TYPES = ["omni_purchase", "purchase", "offsite_conversion.fb_pixel_purchase"];
const MESSAGE_TYPE = "onsite_conversion.messaging_conversation_started_7d";
function actionCount(a: Insight["actions"], types: string[]): number {
  for (const t of types) {
    const hit = a?.find((x) => x.action_type === t);
    if (hit) return Number(hit.value) || 0;
  }
  return 0;
}

const EDGE: Record<AdsLevel, string> = { campaign: "campaigns", adset: "adsets", ad: "ads" };

export type AdsReport = { account: { name: string; currency: string }; rows: AdsRow[]; usdToBdt: number | null; fetchedAt: string };

/**
 * Spend and results per campaign / ad set / ad for a date range (yyyy-mm-dd, inclusive; null = all time).
 * Cached for 5 minutes so the page stays fast and Meta's rate limits are respected.
 */
export async function getAdsReport(level: AdsLevel, since: string | null, until: string): Promise<AdsReport> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  cacheTag(META_TAG);

  const cfg = await getAdsConfig();
  if (!cfg) throw new MetaError("Meta Ads সংযোগ করা নেই");
  const act = `act_${cfg.accountId}`;
  const when: Record<string, string> = since ? { time_range: JSON.stringify({ since, until }) } : { date_preset: "maximum" };

  const [account, objects, insights] = await Promise.all([
    graph<{ name: string; currency: string }>(cfg.token, act, { fields: "name,currency" }),
    all<{ id: string; name: string; effective_status: string }>(cfg.token, `${act}/${EDGE[level]}`, { fields: "id,name,effective_status", limit: "500" }),
    all<Insight>(cfg.token, `${act}/insights`, {
      level,
      fields: `${level}_id,${level}_name,spend,impressions,clicks,actions`,
      limit: "500",
      ...when,
    }),
  ]);

  const byId = new Map(insights.map((i) => [String(i[`${level}_id`]), i]));
  const rows: AdsRow[] = objects.map((o) => {
    const i = byId.get(o.id);
    return {
      id: o.id,
      name: o.name,
      status: o.effective_status,
      spend: Number(i?.spend ?? 0),
      impressions: Number(i?.impressions ?? 0),
      clicks: Number(i?.clicks ?? 0),
      purchases: actionCount(i?.actions, PURCHASE_TYPES),
      messages: actionCount(i?.actions, [MESSAGE_TYPE]),
    };
  });
  // Deleted/archived objects that still spent in this period
  for (const [id, i] of byId) {
    if (!rows.some((r) => r.id === id)) {
      rows.push({
        id,
        name: String(i[`${level}_name`] ?? id),
        status: "ARCHIVED",
        spend: Number(i.spend ?? 0),
        impressions: Number(i.impressions ?? 0),
        clicks: Number(i.clicks ?? 0),
        purchases: actionCount(i.actions, PURCHASE_TYPES),
        messages: actionCount(i.actions, [MESSAGE_TYPE]),
      });
    }
  }
  rows.sort((a, b) => b.spend - a.spend || (a.status === "ACTIVE" ? -1 : 1));
  return { account, rows, usdToBdt: cfg.usdToBdt, fetchedAt: new Date().toISOString() };
}

/** Daily account spend (account currency) for profit & loss. */
export async function getDailySpend(since: string | null, until: string): Promise<{ currency: string; usdToBdt: number | null; days: Record<string, number> } | null> {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  cacheTag(META_TAG);
  const cfg = await getAdsConfig();
  if (!cfg) return null;
  const act = `act_${cfg.accountId}`;
  const when: Record<string, string> = since ? { time_range: JSON.stringify({ since, until }) } : { date_preset: "maximum" };
  const [account, rows] = await Promise.all([
    graph<{ currency: string }>(cfg.token, act, { fields: "currency" }),
    all<{ spend?: string; date_start: string }>(cfg.token, `${act}/insights`, { fields: "spend", time_increment: "1", limit: "500", ...when }),
  ]);
  return { currency: account.currency, usdToBdt: cfg.usdToBdt, days: Object.fromEntries(rows.map((r) => [r.date_start, Number(r.spend ?? 0)])) };
}

/** Quick check used by the admin "Test" button. */
export async function testAdsAccount(token: string, accountId: string): Promise<string> {
  const a = await graph<{ name: string; currency: string }>(token, `act_${accountId}`, { fields: "name,currency" });
  return `${a.name} (${a.currency})`;
}
