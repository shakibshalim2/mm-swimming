import { Suspense } from "react";
import { connection } from "next/server";
import { Phone } from "lucide-react";
import { site, whatsappLink } from "@/config/site";
import { getSettings } from "@/lib/catalog";
import { WhatsAppIcon } from "./icons";

/** Notice text set in admin Settings; the default text shows while it loads or when empty. */
async function NoticeText() {
  await connection();
  const { announcement } = await getSettings();
  return <span className="font-bangla">{announcement || `${site.orderNotice}:`}</span>;
}

export function AnnouncementBar() {
  return (
    <div className="bg-ocean-deep text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-1 px-4 py-2 text-xs sm:text-sm">
        <Suspense fallback={<span className="font-bangla">{site.orderNotice}:</span>}>
          <NoticeText />
        </Suspense>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-semibold hover:text-aqua"
        >
          <WhatsAppIcon className="size-4" />
          {site.phone}
        </a>
        <a href={site.phoneHref} className="inline-flex items-center gap-1.5 hover:text-aqua">
          <Phone className="size-3.5" />
          <span>Hot Line: {site.hotline}</span>
        </a>
      </div>
    </div>
  );
}
