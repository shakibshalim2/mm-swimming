"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { saveProfitSettings } from "@/app/admin/actions/profit";
import { Button } from "@/components/ui/button";
import { useT } from "../prefs";
import { inputClass, labelClass } from "../ui";
import { useAction } from "../use-action";

/** COD fee % and gateway fee % (inside the "how it's calculated" box). */
export function FeeSettings({ codPct, gatewayPct }: { codPct: number; gatewayPct: number }) {
  const [v, setV] = useState({ cod: String(codPct), gw: String(gatewayPct) });
  const { run, pending, busy } = useAction();
  const t = useT();
  return (
    <form
      className="grid grid-cols-2 gap-3 sm:grid-cols-[10rem_10rem_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        run("save", () => saveProfitSettings({ codFeePercent: Number(v.cod) || 0, gatewayFeePercent: Number(v.gw) || 0 }));
      }}
    >
      <div>
        <label className={labelClass} htmlFor="pl-cod">{t("COD fee (%)", "COD ফি (%)")}</label>
        <input id="pl-cod" type="number" step="0.1" min={0} max={20} value={v.cod} onChange={(e) => setV({ ...v, cod: e.target.value })} className={inputClass} />
      </div>
      <div>
        <label className={labelClass} htmlFor="pl-gw">{t("Gateway fee (%)", "Gateway ফি (%)")}</label>
        <input id="pl-gw" type="number" step="0.1" min={0} max={20} value={v.gw} onChange={(e) => setV({ ...v, gw: e.target.value })} className={inputClass} />
      </div>
      <Button type="submit" disabled={pending} className="col-span-2 sm:col-span-1">
        {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
      </Button>
    </form>
  );
}
