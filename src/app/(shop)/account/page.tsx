import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { CheckCircle2, Clock3, ExternalLink, LogOut, Package, PackageCheck, Star, Truck } from "lucide-react";
import { LoginForm } from "@/components/shop/account/login-form";
import { ReviewButton } from "@/components/shop/account/review-button";
import { STATUS_TEXT, Timeline } from "@/components/shop/order-timeline";
import { site } from "@/config/site";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/db";
import { formatDateTime, formatPrice } from "@/lib/format";
import { steadfastTrackingUrl } from "@/lib/steadfast";
import { cn } from "@/lib/utils";
import { logoutCustomer } from "./actions";

export const metadata: Metadata = {
  title: "My Account",
  description: "মোবাইল নম্বর দিয়ে লগইন করে অর্ডারের অবস্থা দেখুন ও রিভিউ দিন।",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 md:py-12">
      <Suspense fallback={<div className="mx-auto h-[28rem] max-w-md animate-pulse rounded-3xl bg-muted" />}>
        <Account />
      </Suspense>
    </div>
  );
}

const REVIEW_TEXT = { PENDING: "রিভিউ যাচাই হচ্ছে", APPROVED: "রিভিউ দেওয়া হয়েছে", HIDDEN: "রিভিউ দেওয়া হয়েছে" } as const;

async function Account() {
  await connection();
  const me = await getCurrentCustomer();
  if (!me) return <LoginForm />;

  const orders = await prisma.order.findMany({
    where: { phone: me.phone },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: {
      id: true,
      orderNumber: true,
      createdAt: true,
      total: true,
      status: true,
      paymentMethod: true,
      courier: true,
      trackingCode: true,
      courierMessage: true,
      courierUpdatedAt: true,
      items: {
        select: {
          id: true,
          productName: true,
          variantName: true,
          imageUrl: true,
          quantity: true,
          lineTotal: true,
          productId: true,
          product: { select: { slug: true } },
          review: { select: { status: true, rating: true } },
        },
      },
    },
  });
  const delivered = orders.filter((o) => o.status === "DELIVERED").length;
  const running = orders.filter((o) => !["DELIVERED", "CANCELLED", "RETURNED"].includes(o.status)).length;
  const toReview = orders.flatMap((o) => (o.status === "DELIVERED" ? o.items.filter((i) => i.productId && !i.review) : [])).length;

  return (
    <div className="space-y-6">
      {/* Profile */}
      <section className="bg-water relative isolate overflow-hidden rounded-3xl p-6 text-white md:p-8">
        <div className="caustics" aria-hidden="true" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-bangla text-sm text-white/80">স্বাগতম,</p>
            <h1 className="font-display text-2xl font-bold md:text-3xl">{me.name}</h1>
            <p className="mt-1 text-sm text-white/80">{me.phone}</p>
          </div>
          <form action={logoutCustomer}>
            <button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-4 text-sm font-semibold ring-1 ring-white/25 transition hover:bg-white/25">
              <LogOut className="size-4" /> লগআউট
            </button>
          </form>
        </div>
        <dl className="mt-6 grid grid-cols-3 gap-2 md:max-w-lg">
          {[
            { label: "মোট অর্ডার", value: orders.length, icon: Package },
            { label: "চলমান", value: running, icon: Truck },
            { label: "ডেলিভারড", value: delivered, icon: PackageCheck },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/12 p-3 ring-1 ring-white/20 backdrop-blur-sm">
              <s.icon className="size-4 text-aqua" />
              <dd className="mt-1 font-display text-2xl font-bold">{s.value}</dd>
              <dt className="font-bangla text-xs text-white/80">{s.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {toReview > 0 && (
        <p className="flex items-center gap-3 rounded-2xl bg-amber-50 p-4 font-bangla text-sm text-amber-900 ring-1 ring-amber-200">
          <Star className="size-5 shrink-0 fill-amber-400 text-amber-400" />
          {toReview} টি প্রোডাক্টের রিভিউ বাকি। আপনার মতামত অন্য কাস্টমারদের সাহায্য করবে।
        </p>
      )}

      <section aria-labelledby="orders-title">
        <h2 id="orders-title" className="mb-3 font-display text-xl font-bold text-ocean-deep">আমার অর্ডার</h2>
        {orders.length === 0 ? (
          <div className="rounded-3xl bg-white p-10 text-center ring-1 ring-border">
            <p className="font-bangla text-muted-foreground">এখনো কোনো অর্ডার নেই।</p>
            <Link href="/products" className="mt-3 inline-block font-semibold text-ocean hover:underline">প্রোডাক্ট দেখুন</Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {orders.map((o) => (
              <li key={o.id} className="overflow-hidden rounded-3xl bg-white ring-1 ring-border">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-shallow/40 px-4 py-3 md:px-6">
                  <div>
                    <p className="font-mono text-sm font-bold text-ocean-deep">{o.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</p>
                  </div>
                  <p className="text-right">
                    <span className="block font-display text-lg font-bold text-ocean-deep">{formatPrice(o.total)}</span>
                    <span className="text-xs text-muted-foreground">{o.paymentMethod === "BKASH" ? "bKash" : "Cash on Delivery"}</span>
                  </p>
                </div>
                <div className="space-y-4 p-4 md:p-6">
                  <Timeline status={o.status} />
                  <p className="font-bangla text-sm text-foreground/80">{STATUS_TEXT[o.status]}</p>
                  {o.courierMessage && (
                    <div className="flex items-start gap-3 rounded-2xl bg-sky-50 p-3 text-sm ring-1 ring-sky-100">
                      <Truck className="mt-0.5 size-4 shrink-0 text-ocean" />
                      <div className="min-w-0">
                        <p className="font-semibold text-ocean-deep">কুরিয়ারের সর্বশেষ আপডেট</p>
                        <p className="text-foreground/80">{o.courierMessage}</p>
                        {o.courierUpdatedAt && (
                          <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock3 className="size-3" /> {formatDateTime(o.courierUpdatedAt)}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                  {o.courier === "steadfast" && o.trackingCode && (
                    <a href={steadfastTrackingUrl(o.trackingCode)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ocean hover:underline">
                      Steadfast-এ পার্সেল ট্র্যাক করুন <ExternalLink className="size-3.5" />
                    </a>
                  )}
                  <ul className="divide-y rounded-2xl ring-1 ring-border">
                    {o.items.map((it) => (
                      <li key={it.id} className="flex flex-wrap items-center gap-3 p-3">
                        <span className="relative size-14 shrink-0 overflow-hidden rounded-xl border bg-white">
                          {it.imageUrl && <Image src={it.imageUrl} alt="" fill sizes="56px" className="object-contain p-1" />}
                        </span>
                        <span className="min-w-0 flex-1 text-sm">
                          {it.product?.slug ? (
                            <Link href={`/products/${it.product.slug}`} className="line-clamp-2 font-semibold hover:text-ocean">{it.productName}</Link>
                          ) : (
                            <span className="line-clamp-2 font-semibold">{it.productName}</span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {it.variantName ? `${it.variantName} · ` : ""}
                            {it.quantity} পিস · {formatPrice(it.lineTotal)}
                          </span>
                        </span>
                        {o.status === "DELIVERED" && it.productId && (
                          <span className="ml-auto">
                            {it.review ? (
                              <span className={cn("inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold", it.review.status === "PENDING" ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700")}>
                                <CheckCircle2 className="size-3.5" /> {REVIEW_TEXT[it.review.status]}
                              </span>
                            ) : (
                              <ReviewButton orderItemId={it.id} productName={it.productName} />
                            )}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="text-center font-bangla text-sm text-muted-foreground">
        কোনো প্রশ্ন? কল করুন <a href={site.phoneHref} className="font-semibold text-ocean">{site.phone}</a>
      </p>
    </div>
  );
}
