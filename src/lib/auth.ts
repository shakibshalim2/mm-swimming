import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify, SignJWT } from "jose";
import type { AdminRole } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { firstAllowedHref, hasPermission, type Permission } from "@/lib/permissions";

export const SESSION_COOKIE = "mm_admin_session";
const SESSION_DAYS = 7;

function secretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET must be set to a random string of at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

type Session = { adminId: number; version: number };

async function signSessionToken({ adminId, version }: Session): Promise<string> {
  return new SignJWT({ sub: String(adminId), v: version })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
}

/** Reads a session token, or null if invalid/expired. */
async function verifySessionToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const adminId = Number(payload.sub);
    const version = Number(payload.v);
    return Number.isInteger(adminId) && Number.isInteger(version) ? { adminId, version } : null;
  } catch {
    return null;
  }
}

export async function createSession(adminId: number, version: number) {
  (await cookies()).set(SESSION_COOKIE, await signSessionToken({ adminId, version }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.INSECURE_COOKIES !== "true",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export type CurrentAdmin = {
  id: number;
  email: string;
  name: string;
  sessionVersion: number;
  role: AdminRole;
  permissions: string[];
};

/** The logged-in admin, or null. Old sessions (password changed) and turned-off accounts are rejected. */
export async function getCurrentAdmin(): Promise<CurrentAdmin | null> {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const admin = await prisma.adminUser.findUnique({
    where: { id: session.adminId },
    select: { id: true, email: true, name: true, sessionVersion: true, role: true, permissions: true, isActive: true },
  });
  if (!admin || !admin.isActive || admin.sessionVersion !== session.version) return null;
  return { id: admin.id, email: admin.email, name: admin.name, sessionVersion: admin.sessionVersion, role: admin.role, permissions: admin.permissions };
}

/** Use at the start of every admin page and admin server action. */
export async function requireAdmin(): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export const NO_ACCESS_MESSAGE = "এই কাজের অনুমতি আপনার নেই। Main admin-এর সাথে যোগাযোগ করুন।";
export const OWNER_ONLY_MESSAGE = "এই কাজটি শুধু Main admin করতে পারবেন";

/** Pages: users without access to the section go to the first section they can open. */
export async function requirePermissionPage(permission: Permission): Promise<CurrentAdmin> {
  const admin = await requireAdmin();
  if (!hasPermission(admin, permission)) redirect(firstAllowedHref(admin) ?? "/admin/no-access");
  return admin;
}

/** Server actions: the admin when they have every listed permission, otherwise null. */
export async function requirePermission(...permissions: Permission[]): Promise<CurrentAdmin | null> {
  const admin = await requireAdmin();
  return permissions.every((p) => hasPermission(admin, p)) ? admin : null;
}

/** Main-admin-only pages (Team, Activity history). */
export async function requireOwnerPage(): Promise<CurrentAdmin> {
  const admin = await requireAdmin();
  if (admin.role !== "OWNER") redirect(firstAllowedHref(admin) ?? "/admin/no-access");
  return admin;
}

/** Main-admin-only server actions. */
export async function requireOwner(): Promise<CurrentAdmin | null> {
  const admin = await requireAdmin();
  return admin.role === "OWNER" ? admin : null;
}
