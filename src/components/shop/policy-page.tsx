import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { PolicySlug } from "@/config/default-pages";
import { fillPlaceholders, getPolicyPage } from "@/lib/pages";
import { baseOpenGraph } from "@/lib/seo";
import { PageHero } from "./page-hero";
import { RichText } from "./rich-text";

/** Shared metadata for a policy page; a page switched off in admin is kept out of Google. */
export async function policyMetadata(slug: PolicySlug): Promise<Metadata> {
  await connection();
  const p = await getPolicyPage(slug);
  return {
    title: p.label,
    description: p.description,
    alternates: { canonical: `/${slug}` },
    openGraph: { ...baseOpenGraph, url: `/${slug}`, title: p.title, description: p.description },
    ...(p.enabled ? {} : { robots: { index: false, follow: false } }),
  };
}

const dateFmt = new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });

async function PolicyContent({ slug }: { slug: PolicySlug }) {
  await connection();
  const p = await getPolicyPage(slug);
  if (!p.enabled) notFound();
  const text = await fillPlaceholders(p.content);
  return (
    <>
      <PageHero crumb={p.label} title={p.title} subtitle={p.description} />
      <article className="mx-auto max-w-3xl px-4 py-10 md:py-14">
        {p.updatedAt && <p className="mb-6 text-sm text-muted-foreground">সর্বশেষ আপডেট: {dateFmt.format(p.updatedAt)}</p>}
        <div className="[&_h3]:font-display text-[1.05rem] [&_h3]:mt-8 [&_h3]:text-2xl">
          <RichText text={text} />
        </div>
      </article>
    </>
  );
}

/** Privacy / Shipping / Return / Terms pages; text and on/off come from Admin → Pages. */
export function PolicyPageView({ slug }: { slug: PolicySlug }) {
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-3xl animate-pulse px-4 py-10" />}>
      <PolicyContent slug={slug} />
    </Suspense>
  );
}
