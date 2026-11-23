"use server";

import bcrypt from "bcryptjs";
import { refresh } from "next/cache";
import { z } from "zod";
import { AdminRole } from "@/generated/prisma/enums";
import { logActivity } from "@/lib/activity";
import { OWNER_ONLY_MESSAGE, requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PERMISSION_KEYS, PERMISSIONS, type Permission } from "@/lib/permissions";
import type { ActionResult } from "./orders";

const password = z.string().min(10, "Password কমপক্ষে ১০ অক্ষর").max(200, "Password অনেক বড়");
const permissionList = z
  .array(z.enum(PERMISSION_KEYS as [Permission, ...Permission[]]))
  .max(PERMISSION_KEYS.length)
  .transform((list) => [...new Set(list)]);

const accessSchema = z
  .object({ role: z.enum(AdminRole), permissions: permissionList })
  .refine((a) => a.role === "OWNER" || a.permissions.some((p) => p !== "delete"), {
    message: "কমপক্ষে একটি সেকশনের access দিন",
  });

const createSchema = z.object({
  name: z.string().trim().min(2, "নাম লিখুন").max(100, "নাম অনেক বড়"),
  email: z.email("সঠিক ইমেইল দিন").max(150).transform((e) => e.trim().toLowerCase()),
  password,
  access: accessSchema,
});

const labelOf = (p: string) => PERMISSIONS.find((x) => x.key === p)?.label ?? p;
const describe = (role: string, permissions: string[]) =>
  role === "OWNER" ? "Main admin (সব access)" : permissions.map(labelOf).join(", ") || "কিছু না";

export async function createTeamMember(input: unknown): Promise<ActionResult> {
  const me = await requireOwner();
  if (!me) return { ok: false, message: OWNER_ONLY_MESSAGE };
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  if (await prisma.adminUser.findUnique({ where: { email: d.email } })) {
    return { ok: false, message: "এই ইমেইলে আগেই একটি account আছে" };
  }
  const user = await prisma.adminUser.create({
    data: {
      name: d.name,
      email: d.email,
      role: d.access.role,
      permissions: d.access.role === "OWNER" ? [] : d.access.permissions,
      passwordHash: await bcrypt.hash(d.password, 12),
    },
  });
  await logActivity(me, {
    action: "team.create",
    section: "team",
    entityId: user.id,
    summary: `${d.name} (${d.email}) কে access দিয়েছেন: ${describe(d.access.role, d.access.permissions)}`,
    details: { role: d.access.role, permissions: d.access.permissions },
  });
  refresh();
  return { ok: true, message: `${d.name} এর account তৈরি হয়েছে` };
}

const idSchema = z.number().int().positive();

/** At least one active main admin must always remain, or nobody could manage the team. */
async function wouldRemoveLastOwner(id: number) {
  const user = await prisma.adminUser.findUnique({ where: { id }, select: { role: true, isActive: true } });
  if (user?.role !== "OWNER" || !user.isActive) return false;
  return (await prisma.adminUser.count({ where: { role: "OWNER", isActive: true } })) <= 1;
}

/** Changes what a member can open. Takes effect on their next click; no logout needed. */
export async function updateTeamAccess(id: unknown, access: unknown): Promise<ActionResult> {
  const me = await requireOwner();
  if (!me) return { ok: false, message: OWNER_ONLY_MESSAGE };
  const uid = idSchema.safeParse(id);
  const a = accessSchema.safeParse(access);
  if (!uid.success) return { ok: false, message: "Invalid user" };
  if (!a.success) return { ok: false, message: a.error.issues[0].message };
  if (uid.data === me.id) return { ok: false, message: "নিজের access নিজে পরিবর্তন করা যাবে না" };
  const before = await prisma.adminUser.findUnique({ where: { id: uid.data } });
  if (!before) return { ok: false, message: "User পাওয়া যায়নি" };
  if (a.data.role === "STAFF" && (await wouldRemoveLastOwner(uid.data))) {
    return { ok: false, message: "কমপক্ষে একজন Main admin থাকতে হবে" };
  }
  const permissions = a.data.role === "OWNER" ? [] : a.data.permissions;
  await prisma.adminUser.update({ where: { id: uid.data }, data: { role: a.data.role, permissions } });
  await logActivity(me, {
    action: "team.access",
    section: "team",
    entityId: uid.data,
    summary: `${before.name} এর access পরিবর্তন করেছেন: ${describe(a.data.role, permissions)}`,
    details: {
      before: describe(before.role, before.permissions),
      after: describe(a.data.role, permissions),
    },
  });
  refresh();
  return { ok: true, message: "Access পরিবর্তন হয়েছে" };
}

/** Turn an account off (can't log in, current sessions stop) or back on. */
export async function setTeamActive(id: unknown, active: unknown): Promise<ActionResult> {
  const me = await requireOwner();
  if (!me) return { ok: false, message: OWNER_ONLY_MESSAGE };
  const uid = idSchema.safeParse(id);
  const on = z.boolean().safeParse(active);
  if (!uid.success || !on.success) return { ok: false, message: "Invalid request" };
  if (uid.data === me.id) return { ok: false, message: "নিজের account নিজে বন্ধ করা যাবে না" };
  if (!on.data && (await wouldRemoveLastOwner(uid.data))) return { ok: false, message: "কমপক্ষে একজন Main admin থাকতে হবে" };
  const user = await prisma.adminUser.update({ where: { id: uid.data }, data: { isActive: on.data } }).catch(() => null);
  if (!user) return { ok: false, message: "User পাওয়া যায়নি" };
  await logActivity(me, {
    action: on.data ? "team.enable" : "team.disable",
    section: "team",
    entityId: user.id,
    summary: `${user.name} এর account ${on.data ? "চালু" : "বন্ধ"} করেছেন`,
  });
  refresh();
  return { ok: true, message: on.data ? "Account চালু হয়েছে" : "Account বন্ধ হয়েছে। উনি আর login করতে পারবেন না।" };
}

export async function resetTeamPassword(id: unknown, newPassword: unknown): Promise<ActionResult> {
  const me = await requireOwner();
  if (!me) return { ok: false, message: OWNER_ONLY_MESSAGE };
  const uid = idSchema.safeParse(id);
  const pw = password.safeParse(newPassword);
  if (!uid.success) return { ok: false, message: "Invalid user" };
  if (!pw.success) return { ok: false, message: pw.error.issues[0].message };
  if (uid.data === me.id) return { ok: false, message: "নিজের password Settings থেকে পরিবর্তন করুন" };
  const user = await prisma.adminUser
    .update({
      where: { id: uid.data },
      data: { passwordHash: await bcrypt.hash(pw.data, 12), sessionVersion: { increment: 1 } },
    })
    .catch(() => null);
  if (!user) return { ok: false, message: "User পাওয়া যায়নি" };
  await logActivity(me, {
    action: "team.password_reset",
    section: "team",
    entityId: user.id,
    summary: `${user.name} এর password রিসেট করেছেন`,
  });
  return { ok: true, message: "নতুন password সেট হয়েছে। ওই user সব ডিভাইস থেকে logout হয়েছেন।" };
}

export async function removeTeamMember(id: unknown): Promise<ActionResult> {
  const me = await requireOwner();
  if (!me) return { ok: false, message: OWNER_ONLY_MESSAGE };
  const uid = idSchema.safeParse(id);
  if (!uid.success) return { ok: false, message: "Invalid user" };
  if (uid.data === me.id) return { ok: false, message: "নিজের account নিজে ডিলিট করা যাবে না" };
  if (await wouldRemoveLastOwner(uid.data)) return { ok: false, message: "কমপক্ষে একজন Main admin থাকতে হবে" };
  const user = await prisma.adminUser.delete({ where: { id: uid.data } }).catch(() => null);
  if (!user) return { ok: false, message: "User পাওয়া যায়নি" };
  // Their history stays (name and email are copied into every record)
  await logActivity(me, {
    action: "team.remove",
    section: "team",
    entityId: user.id,
    summary: `${user.name} (${user.email}) এর account ডিলিট করেছেন`,
  });
  refresh();
  return { ok: true, message: "Account ডিলিট হয়েছে" };
}
