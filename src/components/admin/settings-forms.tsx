"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { changePassword, saveCheckoutPayment, saveSettings } from "@/app/admin/actions/settings";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { showResult } from "./orders-table";
import { useT } from "./prefs";
import { Card, inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

type Settings = {
  deliveryFeeInsideDhaka: number;
  deliveryFeeOutsideDhaka: number;
  deliveryTimeInside: string;
  deliveryTimeOutside: string;
  metaPixelId: string;
  gtmId: string;
  announcement: string;
  contactEmail: string;
  facebookUrl: string;
  officeAddress: string;
  legalName: string;
  tradeLicense: string;
  tinNumber: string;
  binNumber: string;
  hotline: string;
};

export function SettingsForm({ initial }: { initial: Settings }) {
  const [s, setS] = useState(initial);
  const [pending, startTransition] = useTransition();
  const t = useT();
  return (
    <Card className="p-4 md:p-5">
      <form
        className="space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => showResult(await saveSettings(s)));
        }}
      >
        <fieldset className="space-y-3">
          <legend className="mb-2 font-bold text-ocean-deep">{t("Delivery charge", "ডেলিভারি চার্জ")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="fee-in">{t("Inside Dhaka (৳)", "ঢাকার ভিতরে (৳)")}</label>
              <input id="fee-in" type="number" min={0} className={inputClass} value={s.deliveryFeeInsideDhaka}
                onChange={(e) => setS({ ...s, deliveryFeeInsideDhaka: Math.max(0, Number(e.target.value) || 0) })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="fee-out">{t("Outside Dhaka (৳)", "ঢাকার বাইরে (৳)")}</label>
              <input id="fee-out" type="number" min={0} className={inputClass} value={s.deliveryFeeOutsideDhaka}
                onChange={(e) => setS({ ...s, deliveryFeeOutsideDhaka: Math.max(0, Number(e.target.value) || 0) })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="time-in">{t("Delivery time: Dhaka", "ডেলিভারি সময়: ঢাকায়")}</label>
              <input id="time-in" maxLength={40} placeholder="১–২ দিন" className={inputClass} value={s.deliveryTimeInside}
                onChange={(e) => setS({ ...s, deliveryTimeInside: e.target.value })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="time-out">{t("Delivery time: outside Dhaka", "ডেলিভারি সময়: ঢাকার বাইরে")}</label>
              <input id="time-out" maxLength={40} placeholder="২–৪ দিন" className={inputClass} value={s.deliveryTimeOutside}
                onChange={(e) => setS({ ...s, deliveryTimeOutside: e.target.value })} />
            </div>
          </div>
          <p className="font-bangla text-xs text-muted-foreground">{t("Delivery time shows on product cards and product pages. Left empty, the grey example text is used.", "ডেলিভারি সময় প্রোডাক্ট কার্ড ও প্রোডাক্ট পেজে দেখাবে। খালি রাখলে ধূসর লেখাটি দেখাবে।")}</p>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-2 font-bold text-ocean-deep">{t("Website info", "ওয়েবসাইটের তথ্য")}</legend>
          <div>
            <label className={labelClass} htmlFor="announcement">{t("Notice bar (the line at the very top of the website)", "নোটিশ বার (website-এর একদম উপরের লেখা)")}</label>
            <input id="announcement" maxLength={200} placeholder={t("Leave empty for the default text", "খালি রাখলে ডিফল্ট লেখা দেখাবে")} className={inputClass} value={s.announcement}
              onChange={(e) => setS({ ...s, announcement: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="contactEmail">{t("Contact email", "যোগাযোগের ইমেইল")}</label>
              <input id="contactEmail" type="email" maxLength={150} placeholder="info@example.com" className={inputClass} value={s.contactEmail}
                onChange={(e) => setS({ ...s, contactEmail: e.target.value.trim() })} />
            </div>
            <p className="self-end pb-2 font-bangla text-sm text-muted-foreground">
              {t("Put Facebook, YouTube and other social links under", "Facebook, YouTube সহ সব সোশ্যাল লিংক নিচের")} <strong>{t("Social media", "সোশ্যাল মিডিয়া")}</strong>{t(".", " অংশে দিন।")}
            </p>
          </div>
          <div>
            <label className={labelClass} htmlFor="officeAddress">{t("Office address", "অফিসের ঠিকানা")}</label>
            <input id="officeAddress" maxLength={300} placeholder={t("House, road, area, city", "বাসা, রোড, এলাকা, শহর")} className={inputClass} value={s.officeAddress}
              onChange={(e) => setS({ ...s, officeAddress: e.target.value })} />
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-2 font-bold text-ocean-deep">{t("Company & legal (printed on invoices)", "কোম্পানি ও আইনি তথ্য (ইনভয়েসে ছাপা হয়)")}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {([
              ["legalName", t("Company legal name", "কোম্পানির আইনি নাম"), "MM Swimming Pool Engineering"],
              ["hotline", t("Sales hotline", "সেলস হটলাইন"), "01XXXXXXXXX"],
              ["tradeLicense", t("Trade License no.", "ট্রেড লাইসেন্স নং"), ""],
              ["tinNumber", t("e-TIN", "ই-টিআইএন (TIN)"), ""],
              ["binNumber", t("BIN / VAT registration", "বিআইএন / ভ্যাট রেজিস্ট্রেশন"), ""],
            ] as const).map(([key, label, ph]) => (
              <div key={key}>
                <label className={labelClass} htmlFor={`s-${key}`}>{label}</label>
                <input id={`s-${key}`} maxLength={150} placeholder={ph} className={inputClass} value={s[key]} onChange={(e) => setS({ ...s, [key]: e.target.value })} />
              </div>
            ))}
          </div>
          <p className="font-bangla text-xs text-muted-foreground">{t("The hotline also goes into customer SMS ({hotline}).", "হটলাইন কাস্টমারের SMS-এও যায় ({hotline})।")}</p>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-2 font-bold text-ocean-deep">{t("Tracking", "ট্র্যাকিং")}</legend>
          <p className="text-xs text-muted-foreground">
            {t(
              "Add an ID to turn on Meta Pixel / Google Tag Manager on the website. PageView, ViewContent, AddToCart, InitiateCheckout and Purchase events are sent automatically.",
              "ID দিলে website-এ Meta Pixel / Google Tag Manager চালু হবে। PageView, ViewContent, AddToCart, InitiateCheckout ও Purchase ইভেন্ট নিজে থেকেই পাঠানো হয়।",
            )}
          </p>
          <div>
            <label className={labelClass} htmlFor="pixel">Meta Pixel ID</label>
            <input id="pixel" inputMode="numeric" placeholder="e.g. 123456789012345" className={inputClass} value={s.metaPixelId}
              onChange={(e) => setS({ ...s, metaPixelId: e.target.value.trim() })} />
          </div>
          <div>
            <label className={labelClass} htmlFor="gtm">Google Tag Manager ID</label>
            <input id="gtm" placeholder="GTM-XXXXXXX" className={inputClass} value={s.gtmId}
              onChange={(e) => setS({ ...s, gtmId: e.target.value.trim().toUpperCase() })} />
          </div>
        </fieldset>

        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : <Save />} {t("Save settings", "সেটিংস সেভ করুন")}
        </Button>
      </form>
    </Card>
  );
}

export function PasswordForm() {
  const empty = { current: "", next: "", confirm: "" };
  const [f, setF] = useState(empty);
  const [pending, startTransition] = useTransition();
  const t = useT();
  return (
    <Card className="p-4 md:p-5">
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          startTransition(async () => {
            const r = await changePassword(f);
            showResult(r);
            if (r.ok) setF(empty);
          });
        }}
      >
        <h2 className="font-bold text-ocean-deep">{t("Change password", "পাসওয়ার্ড বদলান")}</h2>
        {([
          ["current", t("Current password", "বর্তমান পাসওয়ার্ড"), "current-password"],
          ["next", t("New password (min 10 characters)", "নতুন পাসওয়ার্ড (কমপক্ষে ১০ অক্ষর)"), "new-password"],
          ["confirm", t("Confirm new password", "নতুন পাসওয়ার্ড আবার লিখুন"), "new-password"],
        ] as const).map(([key, label, ac]) => (
          <div key={key}>
            <label className={labelClass} htmlFor={`pw-${key}`}>{label}</label>
            <input id={`pw-${key}`} type="password" autoComplete={ac} className={inputClass} value={f[key]}
              onChange={(e) => setF({ ...f, [key]: e.target.value })} />
          </div>
        ))}
        <Button type="submit" disabled={pending || !f.current || !f.next}>
          {pending && <Loader2 className="animate-spin" />} {t("Update password", "পাসওয়ার্ড আপডেট")}
        </Button>
      </form>
    </Card>
  );
}

/** "Checkout Payment": cash on delivery is always on; personal bKash Send Money is optional. */
export function CheckoutPaymentForm({ initial }: { initial: { bkashEnabled: boolean; bkashNumber: string } }) {
  const [v, setV] = useState(initial);
  const { run, pending, busy } = useAction();
  const t = useT();
  return (
    <Card className="p-4 md:p-5">
      <h2 className="font-bold text-ocean-deep">{t("Checkout payment", "চেকআউট পেমেন্ট")}</h2>
      <p className="mt-1 mb-4 font-bangla text-sm text-muted-foreground">
        {t("Cash on Delivery is always on. Turn on personal bKash Send Money if you need it.", "Cash on Delivery সবসময় চালু থাকবে। প্রয়োজন হলে personal bKash Send Money চালু করুন।")}
      </p>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run("save", () => saveCheckoutPayment(v));
        }}
      >
        <label className="flex cursor-pointer items-start gap-3">
          <Switch checked={v.bkashEnabled} onCheckedChange={(bkashEnabled) => setV({ ...v, bkashEnabled })} className="mt-1" />
          <span>
            <span className="block font-semibold">{t("bKash payment on", "bKash payment চালু")}</span>
            <span className="block font-bangla text-sm text-muted-foreground">{t("When on, checkout shows bKash next to Cash on Delivery.", "চালু করলে checkout-এ Cash on Delivery-এর পাশাপাশি bKash দেখাবে।")}</span>
          </span>
        </label>
        <div>
          <label className={labelClass} htmlFor="bkash-number">{t("Personal bKash number", "পার্সোনাল bKash নম্বর")}</label>
          <input
            id="bkash-number"
            type="tel"
            inputMode="tel"
            maxLength={20}
            placeholder="01XXXXXXXXX"
            value={v.bkashNumber}
            onChange={(e) => setV({ ...v, bkashNumber: e.target.value.trim() })}
            className={inputClass}
          />
          <p className="mt-1 font-bangla text-xs text-muted-foreground">{t("Customers Send Money to this number. Never put a PIN or OTP here.", "Customer এই নম্বরে Send Money করবে। এখানে কখনো PIN বা OTP দেবেন না।")}</p>
        </div>
        <Button type="submit" disabled={pending}>
          {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
        </Button>
      </form>
    </Card>
  );
}
