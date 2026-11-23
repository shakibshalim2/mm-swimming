"use client";

import { useState, useTransition } from "react";
import { Loader2, Save } from "lucide-react";
import { changePassword, saveSettings } from "@/app/admin/actions/settings";
import { Button } from "@/components/ui/button";
import { showResult } from "./orders-table";
import { Card, inputClass, labelClass } from "./ui";

type Settings = {
  deliveryFeeInsideDhaka: number;
  deliveryFeeOutsideDhaka: number;
  metaPixelId: string;
  gtmId: string;
  announcement: string;
  contactEmail: string;
  facebookUrl: string;
  officeAddress: string;
};

export function SettingsForm({ initial }: { initial: Settings }) {
  const [s, setS] = useState(initial);
  const [pending, startTransition] = useTransition();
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
          <legend className="mb-2 font-bold text-ocean-deep">Delivery charge</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="fee-in">Inside Dhaka (৳)</label>
              <input id="fee-in" type="number" min={0} className={inputClass} value={s.deliveryFeeInsideDhaka}
                onChange={(e) => setS({ ...s, deliveryFeeInsideDhaka: Math.max(0, Number(e.target.value) || 0) })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="fee-out">Outside Dhaka (৳)</label>
              <input id="fee-out" type="number" min={0} className={inputClass} value={s.deliveryFeeOutsideDhaka}
                onChange={(e) => setS({ ...s, deliveryFeeOutsideDhaka: Math.max(0, Number(e.target.value) || 0) })} />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-2 font-bold text-ocean-deep">Website info</legend>
          <div>
            <label className={labelClass} htmlFor="announcement">Notice bar (website-এর একদম উপরের লেখা)</label>
            <input id="announcement" maxLength={200} placeholder="খালি রাখলে ডিফল্ট লেখা দেখাবে" className={inputClass} value={s.announcement}
              onChange={(e) => setS({ ...s, announcement: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="contactEmail">Contact email</label>
              <input id="contactEmail" type="email" maxLength={150} placeholder="info@example.com" className={inputClass} value={s.contactEmail}
                onChange={(e) => setS({ ...s, contactEmail: e.target.value.trim() })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="facebookUrl">Facebook page link</label>
              <input id="facebookUrl" type="url" maxLength={300} placeholder="https://facebook.com/..." className={inputClass} value={s.facebookUrl}
                onChange={(e) => setS({ ...s, facebookUrl: e.target.value.trim() })} />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="officeAddress">Office address</label>
            <input id="officeAddress" maxLength={300} placeholder="বাসা, রোড, এলাকা, শহর" className={inputClass} value={s.officeAddress}
              onChange={(e) => setS({ ...s, officeAddress: e.target.value })} />
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="mb-2 font-bold text-ocean-deep">Tracking</legend>
          <p className="text-xs text-muted-foreground">
            ID দিলে website-এ Meta Pixel / Google Tag Manager চালু হবে। PageView, ViewContent, AddToCart, InitiateCheckout ও Purchase ইভেন্ট নিজে থেকেই পাঠানো হয়।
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
          {pending ? <Loader2 className="animate-spin" /> : <Save />} Save settings
        </Button>
      </form>
    </Card>
  );
}

export function PasswordForm() {
  const empty = { current: "", next: "", confirm: "" };
  const [f, setF] = useState(empty);
  const [pending, startTransition] = useTransition();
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
        <h2 className="font-bold text-ocean-deep">Change password</h2>
        {([
          ["current", "Current password", "current-password"],
          ["next", "New password (min 10 characters)", "new-password"],
          ["confirm", "Confirm new password", "new-password"],
        ] as const).map(([key, label, ac]) => (
          <div key={key}>
            <label className={labelClass} htmlFor={`pw-${key}`}>{label}</label>
            <input id={`pw-${key}`} type="password" autoComplete={ac} className={inputClass} value={f[key]}
              onChange={(e) => setF({ ...f, [key]: e.target.value })} />
          </div>
        ))}
        <Button type="submit" disabled={pending || !f.current || !f.next}>
          {pending && <Loader2 className="animate-spin" />} Update password
        </Button>
      </form>
    </Card>
  );
}
