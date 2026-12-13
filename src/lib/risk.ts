/**
 * Customer risk from their own order history (matched by phone number).
 *
 * score = (cancelled + returned × 1.5) ÷ finished orders × 100, capped at 100
 *   finished = delivered + cancelled + returned
 *   returns weigh more: the courier fee is lost both ways.
 * A customer with 3+ deliveries gets 10 points off (proven buyer).
 * No finished order yet → "New".
 */
export type RiskLevel = "new" | "trusted" | "medium" | "high" | "very-high";
export type History = { orders: number; delivered: number; cancelled: number; returned: number };
export type Risk = { level: RiskLevel; score: number | null };

export function riskOf(h: History): Risk {
  const finished = h.delivered + h.cancelled + h.returned;
  if (finished === 0) return { level: "new", score: null };
  let score = ((h.cancelled + h.returned * 1.5) / finished) * 100;
  if (h.delivered >= 3) score -= 10;
  score = Math.round(Math.min(100, Math.max(0, score)));
  const level: RiskLevel = score <= 25 ? "trusted" : score <= 50 ? "medium" : score <= 75 ? "high" : "very-high";
  return { level, score };
}

export const RISK_META: Record<RiskLevel, { label: string; range: string; rangeEn: string; dot: string; badge: string }> = {
  new: { label: "New Customer", range: "এখনো কোনো অর্ডার শেষ হয়নি", rangeEn: "No finished order yet", dot: "bg-violet-400", badge: "bg-violet-50 text-violet-700 ring-violet-200" },
  trusted: { label: "Trusted", range: "Risk score 0–25", rangeEn: "Risk score 0–25", dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  medium: { label: "Medium Risk", range: "Risk score 26–50", rangeEn: "Risk score 26–50", dot: "bg-amber-400", badge: "bg-amber-50 text-amber-800 ring-amber-200" },
  high: { label: "High Risk", range: "Risk score 51–75", rangeEn: "Risk score 51–75", dot: "bg-orange-500", badge: "bg-orange-50 text-orange-700 ring-orange-200" },
  "very-high": { label: "Very High Risk", range: "Risk score 76–100", rangeEn: "Risk score 76–100", dot: "bg-rose-500", badge: "bg-rose-50 text-rose-700 ring-rose-200" },
};

export const RISK_LEVELS = Object.keys(RISK_META) as RiskLevel[];
