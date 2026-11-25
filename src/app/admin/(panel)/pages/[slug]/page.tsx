import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PolicyEditor } from "@/components/admin/pages/policy-editor";
import { PageHeader } from "@/components/admin/ui";
import { isPolicySlug } from "@/config/default-pages";
import { requirePermissionPage } from "@/lib/auth";
import { getPolicyPage } from "@/lib/pages";

export const metadata: Metadata = { title: "Edit page" };

export default async function EditPolicyPage(props: { params: Promise<{ slug: string }> }) {
  await requirePermissionPage("pages");
  const { slug } = await props.params;
  if (!isPolicySlug(slug)) notFound();
  const p = await getPolicyPage(slug);

  return (
    <>
      <Link href="/admin/pages" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ocean hover:underline">
        <ArrowLeft className="size-4" /> Pages & Photos
      </Link>
      <PageHeader title={p.label} description={p.isDefault ? "এখন শুরুর (default) লেখা দেখানো হচ্ছে। এডিট করে সেভ করলে আপনার লেখা দেখাবে।" : undefined} />
      <PolicyEditor key={p.updatedAt?.toISOString() ?? "default"} initial={{ slug, title: p.title, content: p.content, enabled: p.enabled }} isDefault={p.isDefault} />
    </>
  );
}
