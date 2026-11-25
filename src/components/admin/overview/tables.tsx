import { Droplet, Trash2 } from "lucide-react";
import { GROUPS, type Overview } from "@/lib/overview/data";
import { cn } from "@/lib/utils";
import { Card } from "../ui";
import { bn, GROUP_META, money, pct } from "./meta";

function Head({ title, note }: { title: string; note?: string }) {
  return (
    <div className="flex flex-col gap-1 border-b px-4 py-4 md:flex-row md:items-baseline md:justify-between md:px-5">
      <h2 className="text-lg font-bold text-ocean-deep">{title}</h2>
      {note && (
        <p className="font-bangla text-sm text-muted-foreground">{note}</p>
      )}
    </div>
  );
}

/** Totals since the shop opened; ignores the date filter. */
export function AllTimeTable({ o }: { o: Overview }) {
  const total = o.all.total.count;
  return (
    <Card className="overflow-hidden">
      <Head
        title="সব সময়ের মোট হিসাব"
        note="উপরের সময় যা-ই বাছুন, এখানে শুরু থেকে আজ পর্যন্ত সব অর্ডারের হিসাব।"
      />
      <ul className="divide-y">
        {GROUPS.map((g) => {
          const m = GROUP_META[g];
          return (
            <li
              key={g}
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 md:grid-cols-[1.4fr_1fr_1fr_0.8fr] md:px-5"
            >
              <span
                className={cn(
                  "inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold",
                  m.soft,
                )}
              >
                <m.icon className="size-4" /> {m.label}
              </span>
              <span className="text-right font-bold md:text-left">
                {bn(o.all[g].count)} টি
              </span>
              <span className="text-sm text-muted-foreground md:text-base md:text-foreground">
                {money(o.all[g].amount)}
              </span>
              <span className="text-right text-sm font-semibold text-muted-foreground">
                {g === "deleted"
                  ? "—"
                  : pct(total ? (o.all[g].count / total) * 100 : 0)}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="border-t bg-muted/40 px-4 py-3 font-bangla text-sm text-muted-foreground md:px-5">
        ডিলিট করা অর্ডার মোট অর্ডারের মধ্যে ধরা হয় না, তাই তার % দেখানো হয়নি।
      </p>
    </Card>
  );
}

const when = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
});

/** Orders deleted in the chosen period (newest first, up to 100). */
export function DeletedList({ o, label }: { o: Overview; label: string }) {
  return (
    <Card className="overflow-hidden">
      <Head
        title="ডিলিট করা অর্ডারের তালিকা"
        note={`${label}: ডিলিট করার তারিখ ধরে, সর্বোচ্চ ১০০টি।`}
      />
      {o.deleted.length === 0 ? (
        <p className="flex items-center gap-2 px-4 py-5 font-bangla text-muted-foreground md:px-5">
          <Trash2 className="size-4" /> এই সময়ে কোনো অর্ডার ডিলিট করা হয়নি।
        </p>
      ) : (
        <ul className="divide-y">
          {o.deleted.map((d, i) => (
            <li
              key={`${d.orderNumber}-${i}`}
              className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 px-4 py-3 text-sm md:grid-cols-[1fr_1.2fr_auto_auto] md:px-5"
            >
              <span className="font-semibold text-ocean-deep">
                #{d.orderNumber}
              </span>
              <span className="text-right font-semibold md:order-3">
                {money(d.total)}
              </span>
              <span className="text-muted-foreground md:order-2">
                {d.customerName} · {d.phone}
              </span>
              <span className="text-right text-xs text-muted-foreground md:order-4 md:text-sm">
                {when.format(d.deletedAt)} · {d.by}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

const COLS = [
  ["delivered", "ডেলিভারি"],
  ["running", "চলমান"],
  ["cancelled", "বাতিল"],
  ["returned", "ফেরত"],
] as const;

/** Which products were ordered, how many pieces, and in what state. */
export function ProductTable({ o, label }: { o: Overview; label: string }) {
  const totalQty = o.products.reduce((s, p) => s + p.qty, 0);
  return (
    <Card className="overflow-hidden">
      <Head
        title="কোন প্রোডাক্ট কতটা অর্ডার হয়েছে"
        note={`${label}: অর্ডারের তারিখ ধরে। টাকায় ডেলিভারি চার্জ ধরা হয়নি।`}
      />
      {o.products.length === 0 ? (
        <p className="px-4 py-5 font-bangla text-muted-foreground md:px-5">
          এই সময়ে কোনো অর্ডার নেই।
        </p>
      ) : (
        <>
          <div className="hidden grid-cols-[2fr_repeat(6,minmax(0,1fr))] gap-3 border-b bg-muted/40 px-5 py-2 text-center text-xs font-semibold text-muted-foreground md:grid">
            <span className="text-left">প্রোডাক্ট</span>
            <span>মোট পিস</span>
            {COLS.map(([k, l]) => (
              <span key={k}>{l}</span>
            ))}
            <span>টাকা</span>
          </div>
          <ol className="divide-y">
            {o.products.map((p, i) => {
              const share = totalQty ? (p.qty / totalQty) * 100 : 0;
              return (
                <li
                  key={p.name}
                  className="grid gap-3 px-4 py-3.5 md:grid-cols-[2fr_repeat(6,minmax(0,1fr))] md:items-center md:px-5"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-5 pt-1 text-sm text-muted-foreground">
                      {bn(i + 1)}
                    </span>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-shallow text-ocean">
                      <Droplet className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold text-ocean-deep">
                        {p.name}
                      </p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <span
                            className="block h-full rounded-full bg-ocean"
                            style={{ width: `${share}%` }}
                          />
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {pct(share)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-center text-sm sm:grid-cols-6 md:contents">
                    <div className="rounded-lg bg-muted/50 p-1.5 md:bg-transparent md:p-0">
                      <dt className="text-xs text-muted-foreground md:sr-only">
                        মোট পিস
                      </dt>
                      <dd className="font-bold">{bn(p.qty)}</dd>
                    </div>
                    {COLS.map(([k, l]) => (
                      <div
                        key={k}
                        className="rounded-lg bg-muted/50 p-1.5 md:bg-transparent md:p-0"
                      >
                        <dt className="text-xs text-muted-foreground md:sr-only">
                          {l}
                        </dt>
                        <dd
                          className="font-semibold"
                          style={{
                            color: p.byGroup[k]
                              ? GROUP_META[k].color
                              : undefined,
                          }}
                        >
                          {bn(p.byGroup[k])}
                        </dd>
                      </div>
                    ))}
                    <div className="rounded-lg bg-muted/50 p-1.5 md:bg-transparent md:p-0">
                      <dt className="text-xs text-muted-foreground md:sr-only">
                        টাকা
                      </dt>
                      <dd className="font-semibold whitespace-nowrap">
                        {money(p.amount)}
                      </dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ol>
        </>
      )}
      {o.products.length > 0 && (
        <p className="border-t bg-muted/40 px-4 py-3 font-bangla text-sm text-muted-foreground md:px-5">
          মোট {bn(o.products.length)} ধরনের প্রোডাক্ট, {bn(totalQty)} পিস।
          প্রোডাক্টের নাম ধরে গোনা হয়: নাম বদলালে পুরোনো অর্ডার পুরোনো নামেই দেখাবে।
        </p>
      )}
    </Card>
  );
}
