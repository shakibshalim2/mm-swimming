"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Loader2, Minus, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createManualOrder } from "@/app/admin/actions/orders";
import { useLocationOptions } from "@/components/shop/checkout-form";
import { Button } from "@/components/ui/button";
import { formatPrice, normalizeBdPhone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useT } from "./prefs";
import { Card, ORDER_SOURCES, SOURCE_LABEL, inputClass, labelClass } from "./ui";

type ProductOption = {
  id: number;
  name: string;
  fullName: string;
  sku: string | null;
  price: number;
  isActive: boolean;
  inStock: boolean;
  image: string | null;
  variants: { id: number; name: string; price: number; inStock: boolean }[];
};

type Line = { key: string; productId: number; variantId: number | null; quantity: number; unitPrice: number };

const toInt = (v: string) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export function ManualOrderForm({
  cities,
  fees,
  products,
}: {
  cities: { id: number; name: string; insideDhaka: boolean }[];
  fees: { inside: number; outside: number };
  products: ProductOption[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    email: "",
    cityId: "",
    zoneId: "",
    areaId: "",
    address: "",
    note: "",
    adminNote: "",
    source: "PHONE" as (typeof ORDER_SOURCES)[number],
    status: "CONFIRMED" as "PENDING" | "CONFIRMED" | "PROCESSING",
  });
  const [lines, setLines] = useState<Line[]>([]);
  const [search, setSearch] = useState("");
  // null = follow the city's default fee; a number = typed by staff
  const [feeOverride, setFeeOverride] = useState<number | null>(null);
  const [discount, setDiscount] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const t = useT();

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: "" }));
  };

  const zones = useLocationOptions("city", form.cityId);
  const areas = useLocationOptions("zone", form.zoneId);
  const city = cities.find((c) => String(c.id) === form.cityId);
  const sortedCities = useMemo(
    () => [...cities].sort((a, b) => Number(b.insideDhaka) - Number(a.insideDhaka) || a.name.localeCompare(b.name)),
    [cities],
  );
  const deliveryFee = feeOverride ?? (city ? (city.insideDhaka ? fees.inside : fees.outside) : 0);
  const subtotal = lines.reduce((n, l) => n + l.unitPrice * l.quantity, 0);
  const total = Math.max(0, subtotal - discount) + deliveryFee;

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => p.fullName.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q))
      .slice(0, 8);
  }, [search, products]);

  const addProduct = (p: ProductOption) => {
    const variant = p.variants.find((v) => v.inStock) ?? p.variants[0] ?? null;
    setLines((ls) => {
      const existing = ls.find((l) => l.productId === p.id && l.variantId === (variant?.id ?? null));
      if (existing) return ls.map((l) => (l === existing ? { ...l, quantity: Math.min(999, l.quantity + 1) } : l));
      return [
        ...ls,
        { key: `${p.id}-${Date.now()}`, productId: p.id, variantId: variant?.id ?? null, quantity: 1, unitPrice: variant?.price ?? p.price },
      ];
    });
    setSearch("");
    setErrors((e) => ({ ...e, items: "" }));
  };

  const updateLine = (key: string, change: Partial<Line>) =>
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...change } : l)));

  const validate = () => {
    const e: Record<string, string> = {};
    if (form.customerName.trim().length < 2) e.customerName = t("Enter the customer's name", "কাস্টমারের নাম লিখুন");
    if (!normalizeBdPhone(form.phone)) e.phone = t("Enter a valid mobile number (01XXXXXXXXX)", "সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)");
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = t("Enter a valid email", "সঠিক ইমেইল দিন");
    if (!form.cityId) e.cityId = t("Choose the district / city", "জেলা/শহর নির্বাচন করুন");
    if (!form.zoneId) e.zoneId = t("Choose the thana / zone", "থানা/জোন নির্বাচন করুন");
    if (form.address.trim().length < 3) e.address = t("Enter the address", "ঠিকানা লিখুন");
    if (lines.length === 0) e.items = t("Add at least one product", "কমপক্ষে একটি প্রোডাক্ট যোগ করুন");
    if (discount > subtotal) e.discount = t("Discount is more than the products' total", "ডিসকাউন্ট প্রোডাক্টের মোট দামের চেয়ে বেশি");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) {
      toast.error(t("Fix the boxes marked in red", "লাল চিহ্নিত ঘরগুলো ঠিক করুন"));
      return;
    }
    startTransition(async () => {
      try {
        const result = await createManualOrder({
          ...form,
          cityId: Number(form.cityId),
          zoneId: Number(form.zoneId),
          areaId: form.areaId ? Number(form.areaId) : null,
          deliveryFee,
          discount,
          items: lines.map(({ productId, variantId, quantity, unitPrice }) => ({ productId, variantId, quantity, unitPrice })),
        });
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        toast.success(result.message);
        router.push(`/admin/orders/${result.id}`);
      } catch {
        toast.error(t("Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"));
      }
    });
  };

  const err = (key: string) =>
    errors[key] ? <p className="mt-1 font-bangla text-xs font-semibold text-destructive">{errors[key]}</p> : null;

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        {/* Products */}
        <Card className="p-4 md:p-5">
          <h2 className="mb-3 font-bold text-ocean-deep">{t("Products", "প্রোডাক্ট")}</h2>
          <div className="relative">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (matches[0]) addProduct(matches[0]);
                }
              }}
              maxLength={100}
              placeholder={t("Search by product name or code…", "প্রোডাক্টের নাম বা code লিখে খুঁজুন…")}
              aria-label={t("Search products", "প্রোডাক্ট খুঁজুন")}
              className={cn(inputClass, "pl-9")}
            />
            {matches.length > 0 && (
              <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-md border bg-white shadow-lg">
                {matches.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => addProduct(p)}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-muted"
                    >
                      <span className="relative size-10 shrink-0 overflow-hidden rounded border bg-white">
                        {p.image && <Image src={p.image} alt="" fill sizes="40px" className="object-contain" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 font-semibold">{p.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {p.variants.length ? `${p.variants.length} options` : formatPrice(p.price)}
                          {!p.isActive && " · Hidden"}
                          {!p.inStock && " · Out of stock"}
                        </span>
                      </span>
                      <Plus className="size-4 text-ocean" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {search.trim() && matches.length === 0 && (
              <p className="mt-2 text-sm text-muted-foreground">{t("No products found", "কোনো প্রোডাক্ট পাওয়া যায়নি")}</p>
            )}
          </div>
          {err("items")}

          {lines.length > 0 && (
            <ul className="mt-4 divide-y rounded-md border">
              {lines.map((line) => {
                const p = products.find((x) => x.id === line.productId)!;
                return (
                  <li key={line.key} className="flex flex-wrap items-center gap-3 p-3">
                    <span className="relative size-12 shrink-0 overflow-hidden rounded border bg-white">
                      {p.image && <Image src={p.image} alt="" fill sizes="48px" className="object-contain" />}
                    </span>
                    <div className="min-w-40 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold">{p.name}</p>
                      {p.variants.length > 0 && (
                        <select
                          value={line.variantId ?? ""}
                          onChange={(e) => {
                            const v = p.variants.find((x) => x.id === Number(e.target.value));
                            if (v) updateLine(line.key, { variantId: v.id, unitPrice: v.price });
                          }}
                          aria-label={t("Option", "অপশন")}
                          className={cn(inputClass, "mt-1 h-8 w-auto text-xs")}
                        >
                          {p.variants.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.name} — {formatPrice(v.price)}{v.inStock ? "" : " (out of stock)"}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <div className="flex items-center rounded-md border">
                      <button
                        type="button"
                        aria-label={t("Decrease quantity", "পরিমাণ কমান")}
                        onClick={() => updateLine(line.key, { quantity: Math.max(1, line.quantity - 1) })}
                        className="grid size-8 place-items-center hover:bg-muted"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <input
                        value={line.quantity}
                        onChange={(e) => updateLine(line.key, { quantity: Math.min(999, Math.max(1, toInt(e.target.value))) })}
                        inputMode="numeric"
                        aria-label={t("Quantity", "পরিমাণ")}
                        className="h-8 w-10 border-x text-center text-sm outline-none"
                      />
                      <button
                        type="button"
                        aria-label={t("Increase quantity", "পরিমাণ বাড়ান")}
                        onClick={() => updateLine(line.key, { quantity: Math.min(999, line.quantity + 1) })}
                        className="grid size-8 place-items-center hover:bg-muted"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <label className="flex items-center gap-1 text-xs text-muted-foreground">
                      ৳
                      <input
                        type="number"
                        min={0}
                        value={line.unitPrice}
                        onChange={(e) => updateLine(line.key, { unitPrice: Math.min(10_000_000, toInt(e.target.value)) })}
                        aria-label={t("Unit price", "একক দাম")}
                        className={cn(inputClass, "h-8 w-24")}
                      />
                    </label>
                    <span className="w-24 text-right text-sm font-bold">{formatPrice(line.unitPrice * line.quantity)}</span>
                    <button
                      type="button"
                      aria-label={t("Remove line", "লাইন সরান")}
                      onClick={() => setLines((ls) => ls.filter((l) => l.key !== line.key))}
                      className="rounded p-1.5 text-muted-foreground hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        {/* Customer */}
        <Card className="p-4 md:p-5">
          <h2 className="mb-3 font-bold text-ocean-deep">{t("Customer", "কাস্টমার")}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="m-name">{t("Name *", "নাম *")}</label>
              <input id="m-name" maxLength={100} value={form.customerName} onChange={(e) => set("customerName", e.target.value)} aria-invalid={!!errors.customerName} className={inputClass} />
              {err("customerName")}
            </div>
            <div>
              <label className={labelClass} htmlFor="m-phone">{t("Phone *", "ফোন *")}</label>
              <input id="m-phone" type="tel" inputMode="tel" maxLength={30} placeholder="01XXXXXXXXX" value={form.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone} className={inputClass} />
              {err("phone")}
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="m-email">{t("Email", "ইমেইল")}</label>
              <input id="m-email" type="email" maxLength={150} value={form.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} className={inputClass} />
              {err("email")}
            </div>
            <div>
              <label className={labelClass} htmlFor="m-city">{t("District / city *", "জেলা / শহর *")}</label>
              <select
                id="m-city"
                value={form.cityId}
                onChange={(e) => {
                  setForm((f) => ({ ...f, cityId: e.target.value, zoneId: "", areaId: "" }));
                  setErrors((x) => ({ ...x, cityId: "" }));
                }}
                aria-invalid={!!errors.cityId}
                className={inputClass}
              >
                <option value="">{t("Choose", "নির্বাচন করুন")}</option>
                {sortedCities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {err("cityId")}
            </div>
            <div>
              <label className={labelClass} htmlFor="m-zone">{t("Thana / zone *", "থানা / জোন *")}</label>
              <select
                id="m-zone"
                value={form.zoneId}
                disabled={!form.cityId || zones.loading}
                onChange={(e) => {
                  setForm((f) => ({ ...f, zoneId: e.target.value, areaId: "" }));
                  setErrors((x) => ({ ...x, zoneId: "" }));
                }}
                aria-invalid={!!errors.zoneId}
                className={inputClass}
              >
                <option value="">{zones.loading ? t("Loading…", "লোড হচ্ছে…") : t("Choose", "নির্বাচন করুন")}</option>
                {zones.options.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
              {err("zoneId")}
            </div>
            <div>
              <label className={labelClass} htmlFor="m-area">{t("Area", "এলাকা")}</label>
              <select
                id="m-area"
                value={form.areaId}
                disabled={!form.zoneId || areas.loading || areas.options.length === 0}
                onChange={(e) => set("areaId", e.target.value)}
                className={inputClass}
              >
                <option value="">{areas.loading ? t("Loading…", "লোড হচ্ছে…") : t("Choose (optional)", "নির্বাচন করুন (ঐচ্ছিক)")}</option>
                {areas.options.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="m-address">{t("Address *", "ঠিকানা *")}</label>
              <textarea id="m-address" rows={2} maxLength={200} value={form.address} onChange={(e) => set("address", e.target.value)} aria-invalid={!!errors.address} className={cn(inputClass, "h-auto py-2")} />
              {err("address")}
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="m-note">{t("Customer note", "কাস্টমারের নোট")}</label>
              <textarea id="m-note" rows={2} maxLength={500} value={form.note} onChange={(e) => set("note", e.target.value)} className={cn(inputClass, "h-auto py-2")} />
            </div>
          </div>
        </Card>
      </div>

      {/* Summary */}
      <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <Card className="space-y-4 p-4 md:p-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="m-source">{t("Came from", "কোথা থেকে এসেছে")}</label>
              <select id="m-source" value={form.source} onChange={(e) => set("source", e.target.value as typeof form.source)} className={inputClass}>
                {ORDER_SOURCES.map((s) => (
                  <option key={s} value={s}>{SOURCE_LABEL[s]}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass} htmlFor="m-status">{t("Status", "স্ট্যাটাস")}</label>
              <select id="m-status" value={form.status} onChange={(e) => set("status", e.target.value as typeof form.status)} className={inputClass}>
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="PROCESSING">Processing</option>
              </select>
            </div>
          </div>

          <dl className="space-y-2 border-t pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("Subtotal", "প্রোডাক্টের দাম")}</dt>
              <dd className="font-semibold">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground"><label htmlFor="m-discount">{t("Discount", "ডিসকাউন্ট")}</label></dt>
              <dd>
                <input id="m-discount" type="number" min={0} value={discount} onChange={(e) => { setDiscount(toInt(e.target.value)); setErrors((x) => ({ ...x, discount: "" })); }} aria-invalid={!!errors.discount} className={cn(inputClass, "h-8 w-28 text-right")} />
              </dd>
            </div>
            {err("discount")}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">
                <label htmlFor="m-fee">{t("Delivery", "ডেলিভারি")}</label>
                {feeOverride !== null && (
                  <button type="button" onClick={() => setFeeOverride(null)} className="ml-2 text-xs font-semibold text-ocean hover:underline">
                    {t("reset", "আগের মতো")}
                  </button>
                )}
              </dt>
              <dd>
                <input id="m-fee" type="number" min={0} value={deliveryFee} onChange={(e) => setFeeOverride(Math.min(100000, toInt(e.target.value)))} className={cn(inputClass, "h-8 w-28 text-right")} />
              </dd>
            </div>
            <div className="flex justify-between border-t pt-3 text-base">
              <dt className="font-bold">{t("Total (COD)", "মোট (COD)")}</dt>
              <dd className="font-extrabold text-ocean-deep">{formatPrice(total)}</dd>
            </div>
          </dl>

          <div>
            <label className={labelClass} htmlFor="m-adminNote">{t("Admin note", "অ্যাডমিন নোট")}</label>
            <textarea id="m-adminNote" rows={2} maxLength={1000} value={form.adminNote} onChange={(e) => set("adminNote", e.target.value)} className={cn(inputClass, "h-auto py-2")} />
          </div>

          <Button type="submit" size="lg" className="h-11 w-full font-bold" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />} {t("Create order", "অর্ডার তৈরি করুন")}
          </Button>
        </Card>
      </div>
    </form>
  );
}
