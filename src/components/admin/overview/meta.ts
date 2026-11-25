import { CircleCheckBig, CircleX, Clock3, Package, RotateCcw, Trash2 } from "lucide-react";
import type { Group } from "@/lib/overview/data";

/** Label, meaning, colour and icon for each order group (Bangla for the shop owner). */
export const GROUP_META: Record<Group, { label: string; hint: string; color: string; soft: string; icon: typeof Package }> = {
  total: { label: "মোট অর্ডার", hint: "এই সময়ে আসা সব অর্ডার", color: "#0b6fb3", soft: "bg-sky-50 text-sky-700", icon: Package },
  delivered: { label: "ডেলিভারি হয়েছে", hint: "কাস্টমার প্রোডাক্ট পেয়েছেন", color: "#059669", soft: "bg-emerald-50 text-emerald-700", icon: CircleCheckBig },
  cancelled: { label: "বাতিল", hint: "অর্ডার বাতিল হয়েছে", color: "#e11d48", soft: "bg-rose-50 text-rose-700", icon: CircleX },
  returned: { label: "ফেরত এসেছে", hint: "কুরিয়ার থেকে ফেরত", color: "#7c3aed", soft: "bg-violet-50 text-violet-700", icon: RotateCcw },
  running: { label: "চলমান", hint: "Pending, Confirmed, Processing বা Shipped", color: "#d97706", soft: "bg-amber-50 text-amber-700", icon: Clock3 },
  deleted: { label: "ডিলিট করা", hint: "অ্যাডমিন থেকে মুছে ফেলা অর্ডার", color: "#64748b", soft: "bg-slate-100 text-slate-600", icon: Trash2 },
};

const bnNum = new Intl.NumberFormat("bn-BD");
export const bn = (n: number) => bnNum.format(n);
export const money = (n: number) => `৳ ${Math.round(n).toLocaleString("en-IN")}`;
export const pct = (n: number) => `${n.toFixed(1)}%`;
