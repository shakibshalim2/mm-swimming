import { connection } from "next/server";
import { JsonLd } from "@/components/seo/json-ld";
import type { FaqGroup, FaqGroupId } from "@/config/faqs";
import { getSettings } from "@/lib/catalog";
import { getFaqGroups, getFaqsFor } from "@/lib/faqs";
import { cn } from "@/lib/utils";
import { FaqList } from "./faq-list";

/** Puts the delivery charges from Admin → Settings into the answers. */
export async function withSettings(groups: FaqGroup[]): Promise<FaqGroup[]> {
  await connection();
  const s = await getSettings();
  const fill = (t: string) =>
    t.replaceAll("{inside}", s.deliveryFeeInsideDhaka.toLocaleString("en-IN")).replaceAll("{outside}", s.deliveryFeeOutsideDhaka.toLocaleString("en-IN"));
  return groups.map((g) => ({ ...g, items: g.items.map((f) => ({ q: f.q, a: fill(f.a) })) }));
}

function FaqJsonLd({ groups }: { groups: FaqGroup[] }) {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: groups.flatMap((g) =>
          g.items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        ),
      }}
    />
  );
}

/** FAQ block at the bottom of a page (only the topics that page needs). */
export async function PageFaq({ ids, className }: { ids: FaqGroupId[]; className?: string }) {
  await connection();
  const groups = await withSettings(await getFaqsFor(ids));
  if (!groups.length) return null;
  return (
    <section aria-labelledby="faq-heading" className={cn("mx-auto max-w-3xl px-4 py-12 md:py-16", className)}>
      <h2 id="faq-heading" className="font-display text-3xl font-bold text-ocean-deep">
        সাধারণ প্রশ্ন ও উত্তর
      </h2>
      <div className="mt-6 space-y-8">
        {groups.map((g) => (
          <div key={g.id}>
            {groups.length > 1 && <h3 className="mb-1 text-sm font-semibold text-muted-foreground">{g.title}</h3>}
            <FaqList items={g.items} />
          </div>
        ))}
      </div>
      <FaqJsonLd groups={groups} />
    </section>
  );
}

/** Home page: every topic from every page, in one place. */
export async function AllFaqs() {
  await connection();
  const groups = await withSettings(await getFaqGroups());
  if (!groups.length) return <p className="font-bangla text-muted-foreground">এখনো কোনো প্রশ্ন যোগ করা হয়নি।</p>;
  return (
    <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
      {groups.map((g) => (
        <div key={g.id}>
          <h3 className="mb-2 text-xl font-semibold text-ocean-deep">{g.title}</h3>
          <FaqList items={g.items} />
        </div>
      ))}
      <FaqJsonLd groups={groups} />
    </div>
  );
}
