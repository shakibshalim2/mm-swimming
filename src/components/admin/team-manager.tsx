"use client";

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { History, KeyRound, Loader2, Pencil, Power, Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/admin/actions/orders";
import {
  createTeamMember,
  removeTeamMember,
  resetTeamPassword,
  setTeamActive,
  updateTeamAccess,
} from "@/app/admin/actions/team";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { PERMISSION_KEYS, PERMISSIONS, type Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { showResult } from "./orders-table";
import { useAdminLang, useT } from "./prefs";
import { Card, Pill, inputClass, labelClass } from "./ui";

type Role = "OWNER" | "STAFF";
type User = {
  id: number;
  name: string;
  email: string;
  role: Role;
  permissions: string[];
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  activityCount: number;
};
type Access = { role: Role; permissions: Permission[] };

const SECTIONS = PERMISSIONS.filter((p) => p.key !== "delete");
const SECTION_KEYS: Permission[] = SECTIONS.map((p) => p.key);

function accessLabel(u: { role: Role; permissions: string[] }, t: (en: string, bn: string) => string) {
  if (u.role === "OWNER") return t("Main admin: everything + Team + History", "মূল অ্যাডমিন: সব access + Team + History");
  const sections = SECTIONS.filter((s) => u.permissions.includes(s.key));
  const full = sections.length === SECTIONS.length;
  const del = u.permissions.includes("delete") ? t(" · Delete", " · ডিলিট") : "";
  return full ? t(`Full access${del}`, `সব access${del}`) : `${sections.map((s) => s.label).join(", ") || t("No access", "কোনো access নেই")}${del}`;
}

/** Choose Main admin / full access / chosen sections, plus delete permission. */
function AccessEditor({ value, onChange }: { value: Access; onChange: (a: Access) => void }) {
  const groupName = useId();
  const sections: Permission[] = value.permissions.filter((p) => p !== "delete");
  const full = value.role === "STAFF" && SECTION_KEYS.every((k) => sections.includes(k));
  const mode = value.role === "OWNER" ? "owner" : full ? "full" : "custom";
  const canDelete = value.permissions.includes("delete");
  const t = useT();
  const lang = useAdminLang();

  const setMode = (m: string) => {
    if (m === "owner") onChange({ role: "OWNER", permissions: [] });
    else if (m === "full") onChange({ role: "STAFF", permissions: [...SECTION_KEYS, ...(canDelete ? (["delete"] as Permission[]) : [])] });
    else onChange({ role: "STAFF", permissions: canDelete ? ["delete"] : [] });
  };
  const toggle = (key: Permission) => {
    const has = value.permissions.includes(key);
    onChange({ role: "STAFF", permissions: has ? value.permissions.filter((p) => p !== key) : [...value.permissions, key] });
  };

  const radio = (m: string, title: string, text: string) => (
    <label className={cn("flex cursor-pointer gap-2 rounded-md border p-2.5 text-sm", mode === m && "border-ocean bg-secondary/50")}>
      <input type="radio" name={groupName} checked={mode === m} onChange={() => setMode(m)} className="mt-0.5 accent-[var(--ocean)]" />
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block font-bangla text-xs text-muted-foreground">{text}</span>
      </span>
    </label>
  );

  return (
    <div className="space-y-2">
      {radio("custom", t("Selected sections", "বাছাই করা অংশ"), t("Can see and work only in the sections ticked below", "শুধু নিচে টিক দেওয়া সেকশনগুলো দেখতে ও কাজ করতে পারবেন"))}
      {radio("full", t("Full access", "সব access"), t("Every section, but not Team or Activity history", "সব সেকশন, কিন্তু Team ও Activity history দেখতে পারবেন না"))}
      {radio("owner", t("Main admin", "মূল অ্যাডমিন"), t("Everything, including giving others access and seeing everyone's history", "সবকিছু, অন্যদের access দেওয়া ও সবার history দেখা সহ"))}
      {value.role === "STAFF" && (
        <div className="rounded-md border p-3">
          {mode === "custom" && (
            <div className="mb-3 grid gap-2 sm:grid-cols-2">
              {SECTIONS.map((s) => (
                <label key={s.key} className="flex cursor-pointer gap-2 text-sm">
                  <input type="checkbox" checked={value.permissions.includes(s.key)} onChange={() => toggle(s.key)} className="mt-0.5 size-4 accent-[var(--ocean)]" />
                  <span>
                    <span className="block font-semibold">{s.label}</span>
                    <span className="block font-bangla text-xs text-muted-foreground">{lang === "en" ? s.hintEn : s.hint}</span>
                  </span>
                </label>
              ))}
            </div>
          )}
          <label className={cn("flex cursor-pointer gap-2 text-sm", mode === "custom" && "border-t pt-3")}>
            <input type="checkbox" checked={canDelete} onChange={() => toggle("delete")} className="mt-0.5 size-4 accent-rose-600" />
            <span>
              <span className="block font-semibold text-rose-700">{t("Allowed to delete", "Delete করার অনুমতি")}</span>
              <span className="block font-bangla text-xs text-muted-foreground">{t("Can delete orders, products, categories and inquiries", "অর্ডার, প্রোডাক্ট, ক্যাটাগরি, inquiry ডিলিট করতে পারবেন")}</span>
            </span>
          </label>
        </div>
      )}
    </div>
  );
}

const emptyForm = { name: "", email: "", password: "" };
const toAccess = (u: { role: Role; permissions: string[] }): Access => ({
  role: u.role,
  permissions: u.permissions.filter((p): p is Permission => (PERMISSION_KEYS as string[]).includes(p)),
});

export function TeamManager({ users, meId }: { users: User[]; meId: number }) {
  const [form, setForm] = useState(emptyForm);
  const [access, setAccess] = useState<Access>({ role: "STAFF", permissions: ["orders"] });
  const [editing, setEditing] = useState<{ id: number; access: Access } | null>(null);
  const [resetFor, setResetFor] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<string | null>(null);
  const t = useT();

  const run = (name: string, fn: () => Promise<ActionResult>, after?: () => void) => {
    setRunning(name);
    startTransition(async () => {
      try {
        const r = await fn();
        showResult(r);
        if (r.ok) after?.();
      } catch {
        toast.error(t("Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"));
      } finally {
        setRunning(null);
      }
    });
  };
  const spin = (name: string) => (pending && running === name ? <Loader2 className="animate-spin" /> : null);

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
      <Card className="divide-y">
        {users.map((u) => (
          <div key={u.id} className={cn("space-y-3 p-4", !u.isActive && "bg-muted/50")}>
            <div className="flex flex-wrap items-start gap-3">
              <div className="min-w-48 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {u.name}
                  {u.id === meId && <span className="text-xs text-muted-foreground">{t("(you)", "(আপনি)")}</span>}
                  {u.role === "OWNER" ? <Pill tone="green">{t("Main admin", "মূল অ্যাডমিন")}</Pill> : <Pill tone="blue">{t("Sub-admin", "সাব-অ্যাডমিন")}</Pill>}
                  {!u.isActive && <Pill tone="red">{t("Off", "বন্ধ")}</Pill>}
                </p>
                <p className="text-sm text-muted-foreground">{u.email}</p>
                <p className="mt-1 text-xs">
                  <span className="font-semibold">{t("Access", "অ্যাক্সেস")}:</span> {accessLabel(u, t)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("Last login", "শেষ লগইন")}: {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : t("never", "কখনো না")} · {t("Added", "যোগ হয়েছে")} {formatDateTime(u.createdAt)}
                </p>
              </div>
              <Link
                href={`/admin/activity?user=${u.id}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium hover:bg-muted"
              >
                <History className="size-4" /> {t("History", "ইতিহাস")} ({u.activityCount})
              </Link>
            </div>

            {u.id !== meId && (
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" className="h-8" onClick={() => setEditing(editing?.id === u.id ? null : { id: u.id, access: toAccess(u) })}>
                  <Pencil /> {t("Access", "অ্যাক্সেস")}
                </Button>
                <Button size="sm" variant="outline" className="h-8" onClick={() => { setResetFor(resetFor === u.id ? null : u.id); setNewPassword(""); }}>
                  <KeyRound /> {t("Password", "পাসওয়ার্ড")}
                </Button>
                <Button size="sm" variant="outline" className="h-8" disabled={pending} onClick={() => run(`active-${u.id}`, () => setTeamActive(u.id, !u.isActive))}>
                  {spin(`active-${u.id}`) ?? <Power />} {u.isActive ? t("Turn off", "বন্ধ করুন") : t("Turn on", "চালু করুন")}
                </Button>
                <ConfirmButton
                  title={t(`Remove ${u.name}'s account?`, `${u.name} এর account ডিলিট করবেন?`)}
                  description={t("They can no longer open the admin panel. Their history stays.", "উনি আর admin প্যানেলে ঢুকতে পারবেন না। ওনার করা কাজের history থেকে যাবে।")}
                  onConfirm={() => run(`del-${u.id}`, () => removeTeamMember(u.id))}
                  disabled={pending}
                  variant="outline"
                >
                  {spin(`del-${u.id}`) ?? <Trash2 />} {t("Remove", "সরান")}
                </ConfirmButton>
              </div>
            )}

            {editing?.id === u.id && (
              <div className="space-y-3 rounded-md bg-muted/40 p-3">
                <AccessEditor value={editing.access} onChange={(a) => setEditing({ id: u.id, access: a })} />
                <div className="flex gap-2">
                  <Button size="sm" disabled={pending} onClick={() => run(`acc-${u.id}`, () => updateTeamAccess(u.id, editing.access), () => setEditing(null))}>
                    {spin(`acc-${u.id}`)} {t("Save access", "অ্যাক্সেস সেভ")}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>{t("Cancel", "বাতিল")}</Button>
                </div>
              </div>
            )}

            {resetFor === u.id && (
              <form
                className="flex flex-wrap gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(`pw-${u.id}`, () => resetTeamPassword(u.id, newPassword), () => { setResetFor(null); setNewPassword(""); });
                }}
              >
                <input
                  type="text"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={10}
                  maxLength={200}
                  placeholder={t("New password (at least 10 characters)", "নতুন password (কমপক্ষে ১০ অক্ষর)")}
                  aria-label={t("New password", "নতুন পাসওয়ার্ড")}
                  className={cn(inputClass, "h-8 flex-1")}
                />
                <Button type="submit" size="sm" className="h-8" disabled={pending || newPassword.length < 10}>
                  {spin(`pw-${u.id}`)} {t("Set password", "পাসওয়ার্ড সেট")}
                </Button>
              </form>
            )}
          </div>
        ))}
      </Card>

      <Card className="h-fit p-4 md:p-5">
        <h2 className="mb-3 flex items-center gap-2 font-bold text-ocean-deep">
          <UserPlus className="size-4" /> {t("New sub-admin", "নতুন সাব-অ্যাডমিন")}
        </h2>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            run("create", () => createTeamMember({ ...form, access }), () => {
              setForm(emptyForm);
              setAccess({ role: "STAFF", permissions: ["orders"] });
            });
          }}
        >
          <div>
            <label className={labelClass} htmlFor="t-name">{t("Name", "নাম")}</label>
            <input id="t-name" required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="t-email">{t("Email (login)", "ইমেইল (লগইন)")}</label>
            <input id="t-email" type="email" required maxLength={150} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="t-password">{t("Password", "পাসওয়ার্ড")}</label>
            <input id="t-password" type="text" autoComplete="new-password" required minLength={10} maxLength={200} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputClass} />
            <p className="mt-1 font-bangla text-xs text-muted-foreground">{t("At least 10 characters. Tell them the password.", "কমপক্ষে ১০ অক্ষর। এটি ওনাকে জানিয়ে দিন।")}</p>
          </div>
          <div>
            <span className={labelClass}>{t("Access", "অ্যাক্সেস")}</span>
            <AccessEditor value={access} onChange={setAccess} />
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {spin("create")} {t("Add member", "সদস্য যোগ করুন")}
          </Button>
        </form>
      </Card>
    </div>
  );
}
