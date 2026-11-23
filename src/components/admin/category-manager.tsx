"use client";

import { useState, useTransition } from "react";
import { Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { deleteCategory, saveCategory } from "@/app/admin/actions/categories";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { showResult } from "./orders-table";
import { Card, inputClass, labelClass } from "./ui";

type Category = {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  sortOrder: number;
  productCount: number;
};

type Draft = { id: number | null; name: string; parentId: number | null; sortOrder: number };

const empty: Draft = { id: null, name: "", parentId: null, sortOrder: 0 };

export function CategoryManager({ categories, canDelete }: { categories: Category[]; canDelete: boolean }) {
  const [draft, setDraft] = useState<Draft>(empty);
  const [pending, startTransition] = useTransition();
  const parents = categories.filter((c) => c.parentId === null);
  const editing = draft.id !== null;

  const save = () =>
    startTransition(async () => {
      const r = await saveCategory(draft);
      showResult(r);
      if (r.ok) setDraft(empty);
    });

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <Card className="overflow-hidden">
        {parents.length === 0 && <p className="p-6 text-sm text-muted-foreground">No categories yet.</p>}
        <ul className="divide-y">
          {parents.map((p) => (
            <li key={p.id}>
              <Row c={p} onEdit={setDraft} pending={pending} startTransition={startTransition} canDelete={canDelete} />
              <ul className="divide-y border-t bg-muted/20">
                {categories
                  .filter((c) => c.parentId === p.id)
                  .map((c) => (
                    <li key={c.id} className="pl-8">
                      <Row c={c} onEdit={setDraft} pending={pending} startTransition={startTransition} canDelete={canDelete} />
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="h-fit space-y-4 p-4 md:p-5">
        <h2 className="font-bold text-ocean-deep">{editing ? "Edit category" : "Add category"}</h2>
        <div>
          <label className={labelClass} htmlFor="c-name">Name</label>
          <input id="c-name" maxLength={100} className={inputClass} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        </div>
        <div>
          <label className={labelClass} htmlFor="c-parent">Parent</label>
          <select
            id="c-parent"
            className={inputClass}
            value={draft.parentId ?? ""}
            onChange={(e) => setDraft({ ...draft, parentId: e.target.value ? Number(e.target.value) : null })}
          >
            <option value="">— None (main category) —</option>
            {parents.filter((p) => p.id !== draft.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="c-sort">Sort order</label>
          <input id="c-sort" type="number" min={0} className={inputClass} value={draft.sortOrder}
            onChange={(e) => setDraft({ ...draft, sortOrder: Math.max(0, Number(e.target.value) || 0) })} />
        </div>
        <div className="flex gap-2">
          <Button onClick={save} disabled={pending || draft.name.trim().length < 2} className="flex-1">
            {pending ? <Loader2 className="animate-spin" /> : editing ? <Save /> : <Plus />} {editing ? "Save" : "Add"}
          </Button>
          {editing && (
            <Button variant="outline" onClick={() => setDraft(empty)}><X /> Cancel</Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function Row({
  c,
  onEdit,
  pending,
  startTransition,
  canDelete,
}: {
  c: Category;
  onEdit: (d: Draft) => void;
  pending: boolean;
  startTransition: (fn: () => Promise<void>) => void;
  canDelete: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-3 px-4 py-3")}>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{c.name}</p>
        <p className="text-xs text-muted-foreground">/{c.slug} · {c.productCount} products</p>
      </div>
      <Button size="sm" variant="ghost" onClick={() => onEdit({ id: c.id, name: c.name, parentId: c.parentId, sortOrder: c.sortOrder })}>
        <Pencil /> Edit
      </Button>
      {canDelete && (
      <ConfirmButton
        title={`"${c.name}" ডিলিট করবেন?`}
        description="এই category-র প্রোডাক্ট ও sub-category ডিলিট হবে না, শুধু category খালি হয়ে যাবে।"
        onConfirm={() => startTransition(async () => showResult(await deleteCategory(c.id)))}
        disabled={pending}
        variant="outline"
      >
        <Trash2 />
      </ConfirmButton>
      )}
    </div>
  );
}
