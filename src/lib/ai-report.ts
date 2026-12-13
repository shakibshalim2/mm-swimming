import "server-only";
import type { OrderStatus } from "@/generated/prisma/client";
import { DEFAULT_AI_MODEL } from "@/lib/ai/config";
import { completeDeepseek } from "@/lib/ai/deepseek";
import { riskByPhone } from "@/lib/customers";
import { prisma } from "@/lib/db";
import { LOW_STOCK } from "@/lib/inventory";
import { DAY_MS, dhakaDateInput, parseRange } from "@/lib/overview/range";
import { getProfitAndLoss } from "@/lib/profit";
import { decryptSecret } from "@/lib/secrets";

/** DeepSeek key for reports: works even when the website chat bubble is switched off. */
export async function reportAi(): Promise<{ apiKey: string; model: string } | null> {
  const s = await prisma.siteSetting.findUnique({ where: { id: 1 }, select: { deepseekApiKeyEnc: true, aiModel: true } });
  const apiKey = decryptSecret(s?.deepseekApiKeyEnc);
  return apiKey ? { apiKey, model: s?.aiModel || DEFAULT_AI_MODEL } : null;
}

const RUNNING: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"];

export type Alert = { tone: "red" | "amber"; title: string; orders: { id: number; orderNumber: string }[]; hint: string; link?: string };

/** Things that need attention right now (independent of the chosen day). */
export async function getAlerts(lang: "bn" | "en" = "bn"): Promise<Alert[]> {
  const en = lang === "en";
  const running = await prisma.order.findMany({
    where: { status: { in: RUNNING } },
    select: { id: true, orderNumber: true, phone: true, sentToCourierAt: true, consignmentId: true },
    orderBy: { createdAt: "desc" },
    take: 500,
  });
  const risks = await riskByPhone(running.map((o) => o.phone));
  const risky = running.filter((o) => ["high", "very-high"].includes(risks.get(o.phone)?.level ?? ""));
  const cutoff = Date.now() - 3 * DAY_MS;
  const stuck = running.filter((o) => o.consignmentId && o.sentToCourierAt && o.sentToCourierAt.getTime() < cutoff);
  const unconfirmed = await prisma.order.findMany({
    where: { status: "PENDING", createdAt: { lt: new Date(Date.now() - DAY_MS) } },
    select: { id: true, orderNumber: true },
    take: 50,
  });
  const alerts: Alert[] = [];
    if (risky.length)
    alerts.push({
      tone: "red",
      title: en ? `${risky.length} high-risk orders still in progress` : `${risky.length} টি high-risk অর্ডার এখনো চলমান`,
      orders: risky,
      hint: en ? "Confirm by phone before sending; take the delivery charge in advance if needed." : "পাঠানোর আগে ফোনে নিশ্চিত হোন, প্রয়োজনে অগ্রিম ডেলিভারি চার্জ নিন।",
    });
  if (stuck.length)
    alerts.push({
      tone: "amber",
      title: en ? `${stuck.length} orders stuck with the courier for over 3 days` : `${stuck.length} টি অর্ডার কুরিয়ারে ৩ দিনের বেশি আটকে আছে`,
      orders: stuck,
      hint: en ? "Check with Steadfast and call the customer." : "Steadfast-এ খোঁজ নিন, কাস্টমারকে ফোন করুন।",
    });
  if (unconfirmed.length)
    alerts.push({
      tone: "amber",
      title: en ? `${unconfirmed.length} orders Pending for over a day` : `${unconfirmed.length} টি অর্ডার ১ দিনের বেশি Pending`,
      orders: unconfirmed,
      hint: en ? "Call and confirm; the longer you wait, the more likely a cancel." : "কল করে কনফার্ম করুন, দেরি হলে বাতিলের সম্ভাবনা বাড়ে।",
    });
  // Beyond orders: money owed back, unfinished checkouts and stock running out
  const [overdue, drafts, low] = await Promise.all([
    prisma.orderReturn.count({ where: { refundStatus: "DUE", refundDueAt: { lt: new Date() } } }),
    prisma.checkoutDraft.count({ where: { status: "OPEN", updatedAt: { gt: new Date(Date.now() - 3 * DAY_MS) } } }),
    prisma.product.count({ where: { isActive: true, inStock: true, stock: { lte: LOW_STOCK } } }),
  ]);
  if (overdue)
    alerts.push({
      tone: "red",
      title: en ? `${overdue} refunds are past their 10 days` : `${overdue} টি টাকা ফেরতের ১০ দিন পার হয়ে গেছে`,
      orders: [],
      hint: en ? "Pay them back and mark them paid in Returns & refunds." : "টাকা ফেরত দিয়ে “ফেরত ও Refund”-এ পরিশোধ করা হয়েছে লিখুন।",
      link: "/admin/returns",
    });
  if (drafts)
    alerts.push({
      tone: "amber",
      title: en ? `${drafts} people left checkout without ordering` : `${drafts} জন চেকআউটে এসে অর্ডার শেষ করেননি`,
      orders: [],
      hint: en ? "Call or WhatsApp them from Incomplete checkouts." : "অসম্পূর্ণ চেকআউট থেকে ফোন বা WhatsApp করুন।",
      link: "/admin/checkouts",
    });
  if (low)
    alerts.push({
      tone: "amber",
      title: en ? `${low} products are running low` : `${low} টি প্রোডাক্টের স্টক কমে গেছে`,
      orders: [],
      hint: en ? "Order more before they run out." : "শেষ হওয়ার আগে আবার আনুন।",
      link: "/admin/inventory?f=low",
    });
  return alerts;
}

/** Numbers for one Bangladesh day (yyyy-mm-dd). */
export async function dayMetrics(day: string) {
  const p = await getProfitAndLoss(parseRange({ range: "custom", from: day, to: day }));
  const t = p.totals;
  const finished = t.delivered + t.failed;
  return {
    day,
    income: t.income,
    profit: t.net,
    orders: t.orders,
    delivered: t.delivered,
    running: t.running,
    runningValue: t.runningValue,
    failed: t.failed,
    failRate: finished ? (t.failed / finished) * 100 : 0,
    cancelled: p.rows.filter((r) => r.status === "CANCELLED").length,
    returned: p.rows.filter((r) => r.status === "RETURNED").length,
    ads: t.ads,
    productCost: t.cost,
    courier: t.courier,
    missingCost: p.missing.length,
  };
}

export type DayMetrics = Awaited<ReturnType<typeof dayMetrics>>;

const SYSTEM = `তুমি একটি বাংলাদেশি অনলাইন শপের (সুইমিং পুল ও পানির যন্ত্রপাতি) ব্যবসায়িক বিশ্লেষক। মালিক প্রযুক্তি জানেন না।
নিয়ম: শুধু দেওয়া সংখ্যা ব্যবহার করো, কিছু বানিয়ে বলবে না। সহজ বাংলায় লেখো। টাকা লিখবে ৳ দিয়ে।
ফরম্যাট (Markdown): "## আজকের অবস্থা" (২-৩ বাক্য), "## সমস্যা" (বুলেট), "## পরামর্শ" (৩-৫টি করণীয় বুলেট, নির্দিষ্ট অর্ডার নম্বর থাকলে উল্লেখ করো)।`;

/** Asks DeepSeek for the day's written report and saves it. */
export async function generateDailyReport(day: string): Promise<string> {
  const ai = await reportAi();
  if (!ai) throw new Error("DeepSeek key বসানো নেই");
  const [m, alerts] = await Promise.all([dayMetrics(day), getAlerts()]);
  const facts = {
    ...m,
    alerts: alerts.map((a) => ({ problem: a.title, orders: a.orders.slice(0, 15).map((o) => o.orderNumber) })),
  };
  const content = await completeDeepseek(ai.apiKey, ai.model, [
    { role: "system", content: SYSTEM },
    { role: "user", content: `তারিখ ${day}-এর হিসাব (JSON):\n${JSON.stringify(facts)}\n\nএই দিনের রিপোর্ট লেখো। লাভ ঋণাত্মক হলে কারণ বুঝিয়ে বলো।` },
  ]);
  await prisma.aiReport.upsert({ where: { day_kind: { day, kind: "daily" } }, update: { content, createdAt: new Date() }, create: { day, kind: "daily", content } });
  return content;
}

/** 14-day "Business Brain": products, profit trend, customers, courier, ads → 3 key decisions. */
export async function generateBrain(): Promise<string> {
  const ai = await reportAi();
  if (!ai) throw new Error("DeepSeek key বসানো নেই");
  const today = dhakaDateInput(new Date());
  const days = Array.from({ length: 14 }, (_, i) => dhakaDateInput(new Date(Date.now() - (13 - i) * DAY_MS)));
  const daily = [];
  for (const d of days) daily.push(await dayMetrics(d));

  const since = new Date(Date.now() - 14 * DAY_MS);
  const [items, risks] = await Promise.all([
    prisma.orderItem.groupBy({ by: ["productName"], where: { order: { createdAt: { gte: since } } }, _sum: { quantity: true, lineTotal: true }, orderBy: { _sum: { quantity: "desc" } }, take: 10 }),
    prisma.order.groupBy({ by: ["status"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
  ]);
  const facts = {
    daily: daily.map((d) => ({ day: d.day, orders: d.orders, delivered: d.delivered, failed: d.failed, income: d.income, ads: Math.round(d.ads), profit: Math.round(d.profit) })),
    topProducts: items.map((i) => ({ name: i.productName.split("|")[0].trim(), qty: i._sum.quantity, amount: i._sum.lineTotal })),
    statusCounts: Object.fromEntries(risks.map((r) => [r.status, r._count._all])),
  };
  const content = await completeDeepseek(
    ai.apiKey,
    ai.model,
    [
      { role: "system", content: SYSTEM.replace(/ফরম্যাট[\s\S]*$/, 'ফরম্যাট (Markdown): "## ট্রেন্ড" (প্রোডাক্ট, লাভ, অর্ডার), "## কাস্টমার ও কুরিয়ার", "## বিজ্ঞাপন", "## ৩টি মূল সিদ্ধান্ত" (৩টি বুলেট)।') },
      { role: "user", content: `শেষ ১৪ দিনের হিসাব (JSON):\n${JSON.stringify(facts)}\n\nবিশ্লেষণ করো।` },
    ],
    1500,
  );
  await prisma.aiReport.upsert({ where: { day_kind: { day: today, kind: "brain" } }, update: { content, createdAt: new Date() }, create: { day: today, kind: "brain", content } });
  return content;
}
