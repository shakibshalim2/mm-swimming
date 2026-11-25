import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, PackageCheck, Phone, PhoneCall, Truck, UserRound } from "lucide-react";
import { PurchaseTracker } from "@/components/shop/purchase-tracker";
import { buttonVariants } from "@/components/ui/button";
import { site } from "@/config/site";
import { prisma } from "@/lib/db";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false, follow: false },
};

export default function OrderPage(props: PageProps<"/order/[token]">) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:py-12">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-md bg-muted" />}>
        <OrderDetails params={props.params} />
      </Suspense>
    </div>
  );
}

function maskPhone(phone: string) {
  return phone.length > 6 ? `${phone.slice(0, 3)}*****${phone.slice(-3)}` : phone;
}

async function OrderDetails({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{32}$/.test(token)) notFound();

  const order = await prisma.order.findUnique({
    where: { publicToken: token },
    include: { items: true },
  });
  if (!order) notFound();

  return (
    <>
      <PurchaseTracker orderNumber={order.orderNumber} total={order.total} />
      <section className="bg-water relative isolate overflow-hidden rounded-3xl px-5 py-8 text-center text-white md:px-10 md:py-10">
        <div className="caustics" aria-hidden="true" />
        <div className="relative mx-auto grid size-20 place-items-center">
          <span className="ripple absolute inset-0 rounded-full bg-white/40" aria-hidden="true" />
          <span className="pop relative grid size-20 place-items-center rounded-full bg-white text-emerald-500 shadow-lg">
            <CheckCircle2 className="size-11" strokeWidth={2.4} />
          </span>
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold md:text-3xl">ধন্যবাদ, {order.customerName.split(" ")[0]}! অর্ডার গ্রহণ করা হয়েছে</h1>
        <p className="mt-3 inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm ring-1 ring-white/25">
          অর্ডার নম্বর <span className="font-mono font-bold tracking-wide">{order.orderNumber}</span>
        </p>
        <p className="mx-auto mt-3 max-w-md font-bangla text-sm text-white/85 md:text-base">
          শীঘ্রই আমাদের প্রতিনিধি {maskPhone(order.phone)} নম্বরে কল করে অর্ডার কনফার্ম করবেন।
        </p>
      </section>

      {/* What happens next */}
      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: PhoneCall, title: "কল করে কনফার্ম", text: "২৪ ঘণ্টার মধ্যে আমরা কল করব" },
          { icon: Truck, title: "কুরিয়ারে পাঠানো", text: "প্যাক করে কুরিয়ারে দেওয়া হবে" },
          { icon: PackageCheck, title: "হাতে পেয়ে পেমেন্ট", text: order.paymentMethod === "BKASH" ? "bKash পেমেন্ট মিলিয়ে নেওয়া হবে" : "পণ্য দেখে টাকা দিন" },
        ].map((s, i) => (
          <li key={s.title} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-border sm:flex-col sm:text-center">
            <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-shallow text-ocean">
              <s.icon className="size-5" />
              <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-ocean text-[11px] font-bold text-white">{i + 1}</span>
            </span>
            <span>
              <span className="block font-bangla font-semibold text-ocean-deep">{s.title}</span>
              <span className="block font-bangla text-xs text-muted-foreground">{s.text}</span>
            </span>
          </li>
        ))}
      </ol>

      {/* Account made from this phone number */}
      <div className="mt-4 flex flex-col items-start gap-3 rounded-2xl bg-sky-50 p-4 ring-1 ring-sky-100 sm:flex-row sm:items-center">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-ocean text-white">
          <UserRound className="size-5" />
        </span>
        <p className="flex-1 font-bangla text-sm text-foreground/80">
          <span className="block font-semibold text-ocean-deep">আপনার অ্যাকাউন্ট তৈরি হয়ে গেছে</span>
          {maskPhone(order.phone)} নম্বর দিয়ে লগইন করে (SMS কোড) অর্ডারের লাইভ আপডেট দেখুন ও ডেলিভারির পর রিভিউ দিন।
        </p>
        <Link href="/account" className={cn(buttonVariants(), "h-10 shrink-0 px-4 font-bold")}>
          আমার অ্যাকাউন্ট
        </Link>
      </div>

      <div className="mt-6 overflow-hidden rounded-2xl border bg-card">
        <ul className="divide-y px-4">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-3 py-3">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-sm border bg-white">
                {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-contain p-0.5" />}
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="line-clamp-2 font-semibold">{item.productName}</span>
                <span className="text-xs text-muted-foreground">
                  {item.variantName ? `${item.variantName} · ` : ""}
                  {item.quantity} × {formatPrice(item.unitPrice)}
                </span>
              </span>
              <span className="text-sm font-bold">{formatPrice(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t p-4 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
          {order.discount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <dt>ছাড়{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
              <dd>−{formatPrice(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between"><dt>Delivery charge</dt><dd>{formatPrice(order.deliveryFee)}</dd></div>
          <div className="flex justify-between border-t pt-2 text-base font-bold">
            <dt>Total ({order.paymentMethod === "BKASH" ? "bKash" : "Cash on Delivery"})</dt>
            <dd className="text-ocean-deep">{formatPrice(order.total)}</dd>
          </div>
        </dl>
        {order.paymentMethod === "BKASH" && (
          <div className="border-t bg-[#e2136e]/5 p-4 font-bangla text-sm">
            <p className="font-semibold">bKash পেমেন্ট</p>
            <p className="text-muted-foreground">
              {maskPhone(order.bkashSender ?? "")} থেকে, TrxID {order.bkashTrxId}। আমরা পেমেন্ট মিলিয়ে অর্ডার কনফার্ম করব।
            </p>
          </div>
        )}
        <div className="border-t p-4 text-sm">
          <p className="font-semibold">Delivery to</p>
          <p className="text-muted-foreground">
            {order.customerName} · {[order.areaName, order.zoneName, order.cityName].filter(Boolean).join(", ")}
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/products" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 font-bold")}>
          আরও কেনাকাটা করুন
        </Link>
        <a href={site.phoneHref} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5 font-bold")}>
          <Phone /> {site.phone}
        </a>
      </div>
      <p className="mt-6 text-center font-bangla text-sm text-muted-foreground">
        পরে অর্ডারের অবস্থা দেখতে অর্ডার নম্বরটি ({order.orderNumber}) লিখে রাখুন এবং{" "}
        <Link href="/track-order" className="font-semibold text-ocean hover:underline">Track Order</Link> পেজে যান।
      </p>
    </>
  );
}
