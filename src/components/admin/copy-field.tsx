"use client";

import { Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { useT } from "./prefs";

/** A link the admin needs to paste somewhere else, with Copy and Open. */
export function CopyField({ label, value }: { label: string; value: string }) {
  const t = useT();
  return (
    <div>
      <p className="mb-1 text-sm font-semibold">{label}</p>
      <div className="flex gap-2">
        <code className="min-w-0 flex-1 truncate rounded-md border bg-muted/50 px-3 py-2 text-xs">{value}</code>
        <button
          type="button"
          onClick={() =>
            navigator.clipboard.writeText(value).then(
              () => toast.success(t("Copied", "কপি হয়েছে")),
              () => toast.error(t("Could not copy", "কপি করা যায়নি")),
            )
          }
          className="grid size-9 shrink-0 place-items-center rounded-lg border bg-card hover:bg-muted"
          aria-label={t(`Copy ${label}`, `${label} কপি`)}
        >
          <Copy className="size-4" />
        </button>
        <a href={value} target="_blank" rel="noreferrer" className="grid size-9 shrink-0 place-items-center rounded-lg border bg-card hover:bg-muted" aria-label={t(`Open ${label}`, `${label} খুলুন`)}>
          <ExternalLink className="size-4" />
        </a>
      </div>
    </div>
  );
}
