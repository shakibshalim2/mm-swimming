import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { CheckoutForm } from "@/components/shop/checkout-form";
import { getCities, getSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:py-12">
      <h1 className="text-2xl font-extrabold text-ocean-deep md:text-3xl">Checkout</h1>
      <p className="mt-1 font-bangla text-muted-foreground">
        আপনার তথ্য দিন। পণ্য হাতে পেয়ে টাকা দিন (ক্যাশ অন ডেলিভারি), অথবা চালু থাকলে bKash-এ পাঠান।
      </p>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-md bg-muted" />}>
        <CheckoutData />
      </Suspense>
    </div>
  );
}

async function CheckoutData() {
  await connection();
  const [cities, settings] = await Promise.all([getCities(), getSettings()]);
  return (
    <CheckoutForm
      cities={cities}
      fees={{ inside: settings.deliveryFeeInsideDhaka, outside: settings.deliveryFeeOutsideDhaka }}
      bkashNumber={settings.bkashEnabled ? settings.bkashNumber : null}
      deliveryTime={{ inside: settings.deliveryTimeInside, outside: settings.deliveryTimeOutside }}
    />
  );
}
