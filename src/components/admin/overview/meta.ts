import { CircleCheckBig, CircleX, Clock3, Package, RotateCcw, Trash2 } from "lucide-react";
import type { Bi } from "@/lib/admin-i18n";
import type { Group } from "@/lib/overview/data";

/** Label, meaning, colour and icon for each order group. */
export const GROUP_META: Record<Group, { label: Bi; color: string; soft: string; icon: typeof Package }> = {
  total: { label: { en: "Total orders", bn: "মোট অর্ডার" }, color: "#0b6fb3", soft: "bg-sky-50 text-sky-700", icon: Package },
  delivered: { label: { en: "Delivered", bn: "ডেলিভারি হয়েছে" }, color: "#059669", soft: "bg-emerald-50 text-emerald-700", icon: CircleCheckBig },
  cancelled: { label: { en: "Cancelled", bn: "বাতিল" }, color: "#e11d48", soft: "bg-rose-50 text-rose-700", icon: CircleX },
  returned: { label: { en: "Returned", bn: "ফেরত এসেছে" }, color: "#7c3aed", soft: "bg-violet-50 text-violet-700", icon: RotateCcw },
  running: { label: { en: "In progress", bn: "চলমান" }, color: "#d97706", soft: "bg-amber-50 text-amber-700", icon: Clock3 },
  deleted: { label: { en: "Deleted", bn: "ডিলিট করা" }, color: "#64748b", soft: "bg-slate-100 text-slate-600", icon: Trash2 },
};

const bnNum = new Intl.NumberFormat("bn-BD");
export const bn = (n: number) => bnNum.format(n);
/** Numbers in the admin's language: Bangla digits in Bangla, plain digits in English */
export const numIn = (lang: "bn" | "en") => (n: number) => (lang === "en" ? n.toLocaleString("en-IN") : bnNum.format(n));
export const money = (n: number) => `৳ ${Math.round(n).toLocaleString("en-IN")}`;
export const pct = (n: number) => `${n.toFixed(1)}%`;
