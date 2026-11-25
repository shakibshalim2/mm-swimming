"use client";

import { useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { bulkProducts, saveProduct } from "@/app/admin/actions/products";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { ProductVideoField } from "./product-video-field";
import { showResult } from "./orders-table";
import { Card, inputClass, labelClass } from "./ui";

export type ProductFormValue = {
  id: number | null;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string;
  description: string;
  price: number;
  salePrice: number | null;
  costPrice: number | null;
  stock: number;
  inStock: boolean;
  isActive: boolean;
  isFeatured: boolean;
  categoryId: number | null;
  sortOrder: number;
  images: string[];
  /** YouTube link or /uploads/videos/… ('' = none) */
  videoUrl: string;
  variants: {
    id: number | null;
    name: string;
    sku: string;
    price: number;
    salePrice: number | null;
    costPrice: number | null;
    stock: number;
    inStock: boolean;
    imageUrl: string | null;
  }[];
};

async function uploadFile(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error || "Upload failed");
  return json.url;
}

const num = (v: string) => Math.max(0, Math.round(Number(v) || 0));
const optionalNum = (v: string) => (v.trim() === "" ? null : num(v));

export function ProductForm({
  initial,
  categories,
  canDelete,
}: {
  initial: ProductFormValue;
  categories: { id: number; name: string; parentId: number | null }[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [uploading, setUploading] = useState(0);
  const [videoBusy, setVideoBusy] = useState(false);
  const [pending, startTransition] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);

  const set = <K extends keyof ProductFormValue>(key: K, value: ProductFormValue[K]) => setP((s) => ({ ...s, [key]: value }));
  const setVariant = (i: number, change: Partial<ProductFormValue["variants"][number]>) =>
    setP((s) => ({ ...s, variants: s.variants.map((v, j) => (j === i ? { ...v, ...change } : v)) }));

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files].slice(0, 15 - p.images.length);
    setUploading((n) => n + list.length);
    for (const file of list) {
      try {
        const url = await uploadFile(file);
        setP((s) => ({ ...s, images: [...s.images, url] }));
      } catch (err) {
        toast.error(`${file.name}: ${err instanceof Error ? err.message : "Upload failed"}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  };

  const moveImage = (i: number, dir: -1 | 1) =>
    setP((s) => {
      const images = [...s.images];
      const j = i + dir;
      if (j < 0 || j >= images.length) return s;
      [images[i], images[j]] = [images[j], images[i]];
      return { ...s, images };
    });

  const submit = () =>
    startTransition(async () => {
      const result = await saveProduct(p);
      showResult(result);
      if (result.ok && result.id && !p.id) router.replace(`/admin/products/${result.id}`);
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="grid gap-6 xl:grid-cols-[1fr_340px]"
    >
      <div className="space-y-6">
        <Card className="space-y-4 p-4 md:p-5">
          <div>
            <label className={labelClass} htmlFor="p-name">Product name *</label>
            <input id="p-name" required maxLength={250} className={inputClass} value={p.name} onChange={(e) => set("name", e.target.value)} />
            <p className="mt-1 text-xs text-muted-foreground">Tip: “Main name | detail | detail” লিখলে প্রথম অংশ বড় করে দেখাবে।</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="p-slug">URL slug</label>
              <input id="p-slug" maxLength={120} className={inputClass} value={p.slug} placeholder="auto from name" onChange={(e) => set("slug", e.target.value)} />
            </div>
            <div>
              <label className={labelClass} htmlFor="p-sku">Product code (SKU)</label>
              <input id="p-sku" maxLength={60} className={inputClass} value={p.sku} onChange={(e) => set("sku", e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="p-short">Short description</label>
            <input id="p-short" maxLength={500} className={inputClass} value={p.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} />
          </div>
          <div>
            <label className={labelClass} htmlFor="p-desc">Description</label>
            <textarea id="p-desc" maxLength={20000} rows={10} className={cn(inputClass, "h-auto py-2 font-bangla")} value={p.description} onChange={(e) => set("description", e.target.value)} />
          </div>
        </Card>

        <Card className="p-4 md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold text-ocean-deep">Images</h2>
            <span className="text-xs text-muted-foreground">প্রথম ছবিটি প্রধান ছবি হিসেবে দেখাবে</span>
          </div>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {p.images.map((src, i) => (
              <li key={src} className="group relative aspect-square overflow-hidden rounded-md border bg-white">
                <Image src={src} alt="" fill sizes="160px" className="object-contain p-1" />
                {i === 0 && <span className="absolute top-1 left-1 rounded-sm bg-ocean px-1.5 text-[0.65rem] font-bold text-white">MAIN</span>}
                <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                  <span className="flex gap-1">
                    <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} className="grid size-6 place-items-center rounded-sm bg-white/90 shadow disabled:opacity-30" aria-label="Move left">
                      <ArrowUp className="size-3.5 -rotate-90" />
                    </button>
                    <button type="button" onClick={() => moveImage(i, 1)} disabled={i === p.images.length - 1} className="grid size-6 place-items-center rounded-sm bg-white/90 shadow disabled:opacity-30" aria-label="Move right">
                      <ArrowDown className="size-3.5 -rotate-90" />
                    </button>
                  </span>
                  <button type="button" onClick={() => set("images", p.images.filter((_, j) => j !== i))} className="grid size-6 place-items-center rounded-sm bg-white/90 text-destructive shadow" aria-label="Remove image">
                    <X className="size-3.5" />
                  </button>
                </div>
              </li>
            ))}
            {p.images.length < 15 && (
              <li>
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="grid aspect-square w-full place-items-center rounded-md border-2 border-dashed text-muted-foreground hover:border-ocean hover:text-ocean"
                >
                  {uploading > 0 ? <Loader2 className="size-6 animate-spin" /> : (
                    <span className="flex flex-col items-center gap-1 text-xs font-semibold"><ImagePlus className="size-6" /> Add images</span>
                  )}
                </button>
              </li>
            )}
          </ul>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple hidden onChange={(e) => onFiles(e.target.files)} />
        </Card>

        <ProductVideoField value={p.videoUrl} onChange={(v) => set("videoUrl", v)} onBusy={setVideoBusy} />

        <Card className="p-4 md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-ocean-deep">Options / Variants</h2>
              <p className="text-xs text-muted-foreground">সাইজ বা টাইপ অনুযায়ী আলাদা দাম থাকলে যোগ করুন। না থাকলে খালি রাখুন।</p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                set("variants", [
                  ...p.variants,
                  { id: null, name: "", sku: "", price: p.price, salePrice: p.salePrice, costPrice: p.costPrice, stock: 0, inStock: true, imageUrl: null },
                ])
              }
            >
              <Plus /> Add option
            </Button>
          </div>
          {p.variants.length > 0 && (
            <div className="space-y-3">
              {p.variants.map((v, i) => (
                <div key={v.id ?? `new-${i}`} className="grid grid-cols-2 gap-2 rounded-md border bg-muted/30 p-3 sm:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto_auto] sm:items-end">
                  <div className="col-span-2 sm:col-span-1">
                    <label className={labelClass}>Option name</label>
                    <input maxLength={100} className={inputClass} value={v.name} placeholder="e.g. 5 meter" onChange={(e) => setVariant(i, { name: e.target.value })} />
                  </div>
                  <div>
                    <label className={labelClass}>Price</label>
                    <input type="number" min={1} className={inputClass} value={v.price} onChange={(e) => setVariant(i, { price: num(e.target.value) })} />
                  </div>
                  <div>
                    <label className={labelClass}>Sale price</label>
                    <input type="number" min={1} className={inputClass} value={v.salePrice ?? ""} onChange={(e) => setVariant(i, { salePrice: optionalNum(e.target.value) })} />
                  </div>
                  <div>
                    <label className={labelClass}>কেনা দাম</label>
                    <input type="number" min={0} className={inputClass} value={v.costPrice ?? ""} placeholder="Cost" onChange={(e) => setVariant(i, { costPrice: optionalNum(e.target.value) })} />
                  </div>
                  <div>
                    <label className={labelClass}>Stock</label>
                    <input type="number" min={0} className={inputClass} value={v.stock} onChange={(e) => setVariant(i, { stock: num(e.target.value) })} />
                  </div>
                  <label className="flex h-9 items-center gap-1.5 text-sm font-semibold">
                    <input type="checkbox" checked={v.inStock} onChange={(e) => setVariant(i, { inStock: e.target.checked })} className="size-4 accent-[var(--ocean)]" /> In stock
                  </label>
                  <button type="button" onClick={() => set("variants", p.variants.filter((_, j) => j !== i))} className="grid h-9 w-9 place-items-center rounded-md text-destructive hover:bg-destructive/10" aria-label="Remove option">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="space-y-6">
        <Card className="space-y-4 p-4 md:p-5 xl:sticky xl:top-6">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="p-price">Price (৳) *</label>
              <input id="p-price" type="number" min={1} required className={inputClass} value={p.price} onChange={(e) => set("price", num(e.target.value))} />
            </div>
            <div>
              <label className={labelClass} htmlFor="p-sale">Sale price (৳)</label>
              <input id="p-sale" type="number" min={1} className={inputClass} value={p.salePrice ?? ""} onChange={(e) => set("salePrice", optionalNum(e.target.value))} />
            </div>
            <div className="col-span-2">
              <label className={labelClass} htmlFor="p-cost">কেনা দাম / Cost (৳)</label>
              <input id="p-cost" type="number" min={0} className={inputClass} value={p.costPrice ?? ""} placeholder="লাভ-ক্ষতির হিসাবের জন্য" onChange={(e) => set("costPrice", optionalNum(e.target.value))} />
              <p className="mt-1 text-xs text-muted-foreground">শুধু অ্যাডমিন দেখতে পান, কাস্টমার নয়।</p>
            </div>
            <div>
              <label className={labelClass} htmlFor="p-stock">Stock qty</label>
              <input id="p-stock" type="number" min={0} className={inputClass} value={p.stock} onChange={(e) => set("stock", num(e.target.value))} />
            </div>
            <div>
              <label className={labelClass} htmlFor="p-sort">Sort order</label>
              <input id="p-sort" type="number" min={0} className={inputClass} value={p.sortOrder} onChange={(e) => set("sortOrder", num(e.target.value))} />
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="p-cat">Category</label>
            <select id="p-cat" className={inputClass} value={p.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : null)}>
              <option value="">No category</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}
            </select>
          </div>
          <div className="space-y-2 rounded-md border p-3">
            {([
              ["isActive", "Show on website"],
              ["inStock", "In stock"],
              ["isFeatured", "Featured on home page"],
            ] as const).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={p[key]} onChange={(e) => set(key, e.target.checked)} className="size-4 accent-[var(--ocean)]" />
                {label}
              </label>
            ))}
          </div>
          <Button type="submit" size="lg" className="h-10 w-full font-bold" disabled={pending || uploading > 0 || videoBusy}>
            {pending ? <Loader2 className="animate-spin" /> : <Save />} {p.id ? "Save changes" : "Create product"}
          </Button>
          {p.id && canDelete && (
            <ConfirmButton
              title="এই প্রোডাক্ট ডিলিট করবেন?"
              description="আগের অর্ডারগুলো ঠিক থাকবে। শুধু লুকাতে চাইলে 'Show on website' বন্ধ করুন।"
              onConfirm={() =>
                startTransition(async () => {
                  const r = await bulkProducts({ ids: [p.id!], action: "delete" });
                  showResult(r);
                  if (r.ok) router.push("/admin/products");
                })
              }
              disabled={pending}
            >
              <Trash2 /> Delete product
            </ConfirmButton>
          )}
        </Card>
      </div>
    </form>
  );
}
