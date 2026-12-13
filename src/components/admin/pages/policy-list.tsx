"use client";

import Link from "next/link";
import { ExternalLink, PencilLine } from "lucide-react";
import { setPolicyPageEnabled } from "@/app/admin/actions/pages";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { Card, Pill } from "../ui";
import { useT } from "../prefs";
import { useAction } from "../use-action";

export type PolicyRow = { slug: string; label: string; title: string; enabled: boolean; isDefault: boolean; updated: string | null };

/** Policy pages with an on/off switch each. */
export function PolicyList({ pages }: { pages: PolicyRow[] }) {
  const { run, pending } = useAction();
  const t = useT();
  return (
    <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
      {pages.map((p) => (
        <li key={p.slug}>
          <Card className={cn("flex h-full flex-col p-4 transition-opacity", !p.enabled && "opacity-75")}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-ocean-deep">{p.label}</p>
                <p className="truncate font-bangla text-sm text-muted-foreground">{p.title}</p>
              </div>
              <label className="flex shrink-0 cursor-pointer items-center gap-2 text-xs font-semibold">
                <span className={p.enabled ? "text-emerald-700" : "text-muted-foreground"}>{p.enabled ? t("On", "চালু") : t("Off", "বন্ধ")}</span>
                <Switch
                  checked={p.enabled}
                  disabled={pending}
                  onCheckedChange={(enabled) => run(p.slug, () => setPolicyPageEnabled({ slug: p.slug, enabled }))}
                  aria-label={t(`Show ${p.label} on the website`, `${p.label} ওয়েবসাইটে দেখাও`)}
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.isDefault ? <Pill>{t("Default text", "আগের লেখা (default)")}</Pill> : <Pill tone="blue">{t("Edited", "এডিট করা হয়েছে")}</Pill>}
              {p.updated && <Pill>{p.updated}</Pill>}
            </div>
            <div className="mt-auto flex gap-2 pt-4">
              <Link
                href={`/admin/pages/${p.slug}`}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-ocean px-3 text-sm font-semibold text-white hover:bg-ocean-deep"
              >
                <PencilLine className="size-4" /> {t("Edit", "এডিট")}
              </Link>
              {p.enabled && (
                <a
                  href={`/${p.slug}`}
                  target="_blank"
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-semibold text-ocean-deep hover:bg-shallow"
                >
                  <ExternalLink className="size-4" /> {t("View", "দেখুন")}
                </a>
              )}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
