import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Phone } from "lucide-react";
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
    <div className="mx-auto max-w-3xl px-4 py-10 md:py-14">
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
      <div className="text-center">
        <CheckCircle2 className="mx-auto size-16 text-whatsapp" />
        <h1 className="mt-4 font-bangla text-2xl font-bold text-ocean-deep md:text-3xl">ধন্যবাদ! আপনার অর্ডার গ্রহণ করা হয়েছে</h1>
        <p className="mt-2 text-muted-foreground">
          Order No: <span className="font-bold text-foreground">{order.orderNumber}</span>
        </p>
        <p className="mt-2 font-bangla text-muted-foreground">
          শীঘ্রই আমাদের প্রতিনিধি {maskPhone(order.phone)} নম্বরে কল করে অর্ডার কনফার্ম করবেন।
        </p>
      </div>

      <div className="mt-8 rounded-md border bg-card">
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
          <div className="flex justify-between"><dt>Delivery charge</dt><dd>{formatPrice(order.deliveryFee)}</dd></div>
          <div className="flex justify-between border-t pt-2 text-base font-bold">
            <dt>Total (Cash on Delivery)</dt>
            <dd className="text-ocean-deep">{formatPrice(order.total)}</dd>
          </div>
        </dl>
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
