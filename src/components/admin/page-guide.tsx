"use client";

import { ChevronDown, Info } from "lucide-react";
import { usePathname } from "next/navigation";
import { useAdminLang, useT } from "@/components/admin/prefs";
import { guideFor } from "@/config/admin-guides";

/** "How to use this page" box under each admin page title (text comes from src/config/admin-guides). */
export function PageGuide() {
  const pathname = usePathname();
  const lang = useAdminLang();
  const t = useT();
  const guide = guideFor(pathname);
  if (!guide) return null;
  return (
    <details key={pathname} className="group mb-5 rounded-2xl border border-sky-200 bg-sky-50 text-foreground print:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 px-3.5 py-2.5 [&::-webkit-details-marker]:hidden">
        <Info className="size-[18px] shrink-0 text-ocean" aria-hidden />
        <span className="min-w-0 flex-1 font-bangla text-sm leading-snug md:text-[15px]">{guide.what[lang]}</span>
        <span className="hidden shrink-0 font-bangla text-sm font-semibold text-ocean sm:inline">{t("How to use", "কীভাবে ব্যবহার করবেন")}</span>
        <ChevronDown className="size-4 shrink-0 text-ocean transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <ol className="list-decimal space-y-1.5 border-t border-sky-200 py-3 pr-4 pl-9 font-bangla text-sm leading-relaxed md:text-[15px]">
        {guide.steps[lang].map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </details>
  );
}
