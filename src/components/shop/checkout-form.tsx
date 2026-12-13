"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, MapPin, ShoppingBag, Truck } from "lucide-react";
import { placeOrder } from "@/app/(shop)/checkout/actions";
import { Button } from "@/components/ui/button";
import { cartSubtotal, useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { checkoutFormSchema, type CheckoutFormInput, type CheckoutFormValues } from "@/lib/validation";
import { cn } from "@/lib/utils";
import { useHydrated } from "./cart-button";
import { CheckoutCoupon, type AppliedCoupon } from "./checkout-coupon";
import { CheckoutPayment, type PaymentChoice } from "./checkout-payment";
import { CheckoutSuggestions } from "./checkout-suggestions";
import { useCartSync } from "./use-cart-sync";
import { useCheckoutDraft } from "./use-checkout-draft";

type Option = { id: number; name: string };

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-white px-3 text-base outline-none transition sm:text-sm focus:border-ring focus:ring-3 focus:ring-ring/20 aria-invalid:border-destructive disabled:bg-muted disabled:text-muted-foreground";

export function useLocationOptions(param: "city" | "zone", value: string) {
  const [state, setState] = useState<{ key: string; options: Option[] }>({ key: "", options: [] });
  const key = value ? `${param}:${value}` : "";

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    fetch(`/api/locations?${param}=${value}`)
      .then((r) => (r.ok ? r.json() : []))
      .then((options: Option[]) => !cancelled && setState({ key, options }))
      .catch(() => !cancelled && setState({ key, options: [] }));
    return () => {
      cancelled = true;
    };
  }, [key, param, value]);

  const loaded = state.key === key;
  return { options: loaded ? state.options : [], loading: !!key && !loaded };
}

export function CheckoutForm({
  cities,
  fees,
  bkashNumber,
  deliveryTime,
}: {
  cities: (Option & { insideDhaka: boolean })[];
  fees: { inside: number; outside: number };
  deliveryTime: { inside: string; outside: string };
  /** Personal bKash number when bKash payment is switched on (Admin → Settings) */
  bkashNumber: string | null;
}) {
  const router = useRouter();
  const hydrated = useHydrated();
  const items = useCart((s) => s.items);
  const clear = useCart((s) => s.clear);
  const [pending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const syncCartNow = useCartSync(hydrated);
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [payment, setPayment] = useState<PaymentChoice>({ method: "COD", sender: "", trxId: "" });

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<CheckoutFormInput, unknown, CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      name: "",
      phone: "",
      email: "",
      cityId: "",
      zoneId: "",
      areaId: "",
      address: "",
      note: "",
      website: "",
    },
  });

  const cityId = useWatch({ control, name: "cityId" });
  const zoneId = useWatch({ control, name: "zoneId" });
  const zones = useLocationOptions("city", cityId);
  const areas = useLocationOptions("zone", zoneId);

  const city = cities.find((c) => String(c.id) === cityId);
  const list = hydrated ? items : [];
  const draftName = useWatch({ control, name: "name" });
  const draftPhone = useWatch({ control, name: "phone" });
  useCheckoutDraft({ phone: draftPhone ?? "", name: draftName ?? "", location: city?.name ?? "", items: list });
  const subtotal = cartSubtotal(list);
  const deliveryFee = city ? (city.insideDhaka ? fees.inside : fees.outside) : null;
  // Shown only while the cart is the same as when the code was applied; the server decides the real discount
  const discount = coupon && coupon.forSubtotal === subtotal ? coupon.discount : 0;
  const total = subtotal - discount + (deliveryFee ?? 0);

  // Show Dhaka first, the rest alphabetically
  const sortedCities = useMemo(
    () => [...cities].sort((a, b) => Number(b.insideDhaka) - Number(a.insideDhaka) || a.name.localeCompare(b.name)),
    [cities],
  );

  const onSubmit = (values: CheckoutFormValues) => {
    setServerError(null);
    if (payment.method === "BKASH" && (!payment.sender.trim() || !payment.trxId.trim())) {
      setServerError("bKash-এ যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি এবং TrxID লিখুন");
      return;
    }
    startTransition(async () => {
      const result = await placeOrder({
        ...values,
        items: list.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
        couponCode: coupon?.code ?? "",
        paymentMethod: payment.method,
        bkashSender: payment.method === "BKASH" ? payment.sender : "",
        bkashTrxId: payment.method === "BKASH" ? payment.trxId : "",
      });
      if (!result.ok) {
        setServerError(result.error);
        // An item may have changed while the visitor was filling the form
        void syncCartNow();
        return;
      }
      try {
        sessionStorage.setItem(
          `mm-order-${result.orderNumber}`,
          JSON.stringify({ total: result.total, items: result.items }),
        );
      } catch {
        // storage unavailable: purchase event just won't include item details
      }
      clear();
      router.replace(`/order/${result.token}`);
    });
  };

  if (hydrated && list.length === 0) {
    return (
      <div className="mt-8 flex flex-col items-center gap-3 rounded-md border border-dashed p-12 text-center">
        <ShoppingBag className="size-12 text-muted-foreground/50" />
        <p className="font-semibold">আপনার কার্ট খালি</p>
        <Link href="/products" className="font-semibold text-ocean hover:underline">
          প্রোডাক্ট দেখুন
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-8 grid gap-8 lg:grid-cols-[1fr_400px]">
      <div className="space-y-6">
        <fieldset className="rounded-md border bg-card p-5 md:p-6 [&>legend+*]:clear-both">
          <legend className="float-left mb-4 w-full font-display text-lg font-bold text-ocean-deep">যোগাযোগের তথ্য</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="আপনার নাম *" error={errors.name?.message} htmlFor="name">
              <input id="name" maxLength={100} autoComplete="name" className={fieldClass} aria-invalid={!!errors.name} {...register("name")} />
            </Field>
            <Field label="মোবাইল নম্বর *" error={errors.phone?.message} htmlFor="phone">
              <input
                id="phone"
                maxLength={30}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="01XXXXXXXXX"
                className={fieldClass}
                aria-invalid={!!errors.phone}
                {...register("phone")}
              />
            </Field>
            <Field label="ইমেইল (ঐচ্ছিক)" error={errors.email?.message} htmlFor="email" className="sm:col-span-2">
              <input id="email" maxLength={150} type="email" autoComplete="email" className={fieldClass} aria-invalid={!!errors.email} {...register("email")} />
            </Field>
          </div>
        </fieldset>

        <fieldset className="rounded-md border bg-card p-5 md:p-6 [&>legend+*]:clear-both">
          <legend className="float-left mb-4 w-full font-display text-lg font-bold text-ocean-deep">ডেলিভারি ঠিকানা</legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="জেলা / শহর *" error={errors.cityId?.message} htmlFor="cityId">
              <select
                id="cityId"
                className={fieldClass}
                aria-invalid={!!errors.cityId}
                {...register("cityId", {
                  onChange: () => {
                    setValue("zoneId", "");
                    setValue("areaId", "");
                  },
                })}
              >
                <option value="">নির্বাচন করুন</option>
                {sortedCities.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="থানা / জোন *" error={errors.zoneId?.message} htmlFor="zoneId">
              <select
                id="zoneId"
                className={fieldClass}
                disabled={!cityId || zones.loading}
                aria-invalid={!!errors.zoneId}
                {...register("zoneId", { onChange: () => setValue("areaId", "") })}
              >
                <option value="">{zones.loading ? "লোড হচ্ছে…" : "নির্বাচন করুন"}</option>
                {zones.options.map((z) => (
                  <option key={z.id} value={z.id}>{z.name}</option>
                ))}
              </select>
            </Field>
            <Field label="এলাকা" error={errors.areaId?.message} htmlFor="areaId">
              <select
                id="areaId"
                className={fieldClass}
                disabled={!zoneId || areas.loading || areas.options.length === 0}
                {...register("areaId")}
              >
                <option value="">{areas.loading ? "লোড হচ্ছে…" : "নির্বাচন করুন"}</option>
                {areas.options.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </Field>
            {/* Delivery charge follows the district; shown here as soon as it is picked */}
            <div
              className={cn(
                "flex items-start gap-3 rounded-2xl p-3 text-sm ring-1 transition-colors sm:col-span-3",
                city ? "bg-emerald-50 ring-emerald-200" : "bg-sky-50 ring-sky-100",
              )}
              aria-live="polite"
            >
              {city ? <Truck className="mt-0.5 size-5 shrink-0 text-emerald-700" /> : <MapPin className="mt-0.5 size-5 shrink-0 text-ocean" />}
              {city ? (
                <p className="font-bangla">
                  <span className="font-semibold text-emerald-800">
                    ডেলিভারি চার্জ {formatPrice(deliveryFee ?? 0)}
                  </span>{" "}
                  <span className="text-foreground/75">
                    ({city.insideDhaka ? "ঢাকার ভিতরে" : "ঢাকার বাইরে"}) · সাধারণত {city.insideDhaka ? deliveryTime.inside : deliveryTime.outside}-এ পৌঁছে যায়
                  </span>
                </p>
              ) : (
                <p className="font-bangla text-foreground/75">
                  জেলা বেছে নিলে ডেলিভারি চার্জ নিজে থেকে বসে যাবে — ঢাকার ভিতরে {formatPrice(fees.inside)}, বাইরে {formatPrice(fees.outside)}।
                </p>
              )}
            </div>
            <Field label="পূর্ণ ঠিকানা *" error={errors.address?.message} htmlFor="address" className="sm:col-span-3">
              <textarea
                id="address"
                maxLength={200}
                rows={2}
                autoComplete="street-address"
                placeholder="বাসা/রোড নং, এলাকা, ল্যান্ডমার্ক"
                className={cn(fieldClass, "h-auto py-2.5")}
                aria-invalid={!!errors.address}
                {...register("address")}
              />
            </Field>
            <Field label="অর্ডার নোট (ঐচ্ছিক)" error={errors.note?.message} htmlFor="note" className="sm:col-span-3">
              <textarea id="note" maxLength={500} rows={2} className={cn(fieldClass, "h-auto py-2.5")} {...register("note")} />
            </Field>
          </div>
          {/* Honeypot: hidden from people, bots fill it in */}
          <div className="absolute -left-[9999px] h-0 overflow-hidden" aria-hidden="true">
            <label htmlFor="website">Website</label>
            <input id="website" tabIndex={-1} autoComplete="off" {...register("website")} />
          </div>
        </fieldset>

        <fieldset className="rounded-md border bg-card p-5 md:p-6 [&>legend+*]:clear-both">
          <legend className="float-left mb-4 w-full font-display text-lg font-bold text-ocean-deep">পেমেন্ট</legend>
          <CheckoutPayment value={payment} onChange={setPayment} bkashNumber={bkashNumber} total={total} />
        </fieldset>

        <CheckoutSuggestions />
      </div>

      <aside className="lg:sticky lg:top-36 lg:self-start">
        <div className="rounded-md border bg-card">
          <h2 className="border-b p-4 text-lg font-bold text-ocean-deep">অর্ডার সারাংশ</h2>
          <ul className="max-h-80 divide-y overflow-y-auto px-4">
            {list.map((item) => (
              <li key={`${item.productId}-${item.variantId}`} className="flex gap-3 py-3">
                <span className="relative size-14 shrink-0 overflow-hidden rounded-sm border bg-white">
                  {item.image && <Image src={item.image} alt="" fill sizes="56px" className="object-contain p-0.5" />}
                  <span className="absolute -top-0 -right-0 grid min-w-5 place-items-center rounded-bl-sm bg-ocean px-1 text-[0.65rem] leading-5 font-bold text-white">
                    {item.quantity}
                  </span>
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="line-clamp-2 font-semibold">{item.name}</span>
                  {item.variantName && <span className="text-xs text-muted-foreground">{item.variantName}</span>}
                </span>
                <span className="text-sm font-bold">{formatPrice(item.unitPrice * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t p-4 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="font-semibold">{formatPrice(subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>কুপন ছাড় ({coupon?.code})</dt>
                <dd className="font-semibold">−{formatPrice(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Delivery charge</dt>
              <dd className="font-semibold">
                {deliveryFee === null ? <span className="text-muted-foreground">শহর নির্বাচন করুন</span> : formatPrice(deliveryFee)}
              </dd>
            </div>
            <div className="flex justify-between border-t pt-3 text-base">
              <dt className="font-bold">Total</dt>
              <dd className="font-extrabold text-ocean-deep">{formatPrice(total)}</dd>
            </div>
          </dl>
          <div className="border-t px-4 py-3">
            <CheckoutCoupon
              items={list.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity }))}
              subtotal={subtotal}
              applied={coupon}
              onChange={setCoupon}
            />
          </div>
          <div className="space-y-3 border-t p-4">
            {serverError && (
              <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm font-semibold text-destructive">
                {serverError}
              </p>
            )}
            <Button type="submit" size="lg" className="h-12 w-full text-base font-bold" disabled={pending || !hydrated}>
              {pending ? <Loader2 className="animate-spin" /> : null}
              অর্ডার কনফার্ম করুন
            </Button>
            <p className="text-center font-bangla text-xs text-muted-foreground">
              অর্ডারের পর আমাদের প্রতিনিধি ফোন করে নিশ্চিত করবেন।
            </p>
          </div>
        </div>
      </aside>
    </form>
  );
}

function Field({
  label,
  error,
  htmlFor,
  className,
  children,
}: {
  label: string;
  error?: string;
  htmlFor: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-xs font-semibold text-destructive">{error}</p>}
    </div>
  );
}
