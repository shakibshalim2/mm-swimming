"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { createSession, deleteSession, getCurrentAdmin } from "@/lib/auth";
import { firstAllowedHref } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { clearFailures, clientIp, recordFailure, tooManyFailures } from "@/lib/rate-limit";

const LOCKOUT_MS = 15 * 60 * 1000;

// Compared against when the email doesn't exist, so response time doesn't reveal valid emails
const DUMMY_HASH = "$2b$12$bZyp6GAtlrIfRA60sXjpb.1bpp1ZAzkgY1EXZVTJWbNHipWVJQ692";

const loginSchema = z.object({
  email: z.email().max(150),
  password: z.string().min(1).max(200),
});

export type LoginState = { error?: string; email?: string } | undefined;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 150);
  const parsed = loginSchema.safeParse({ email, password: String(formData.get("password") ?? "") });
  if (!parsed.success) return { error: "Email ও password দিন", email };

  // Lock out after repeated wrong passwords (per IP and per email)
  const ipKey = `login-ip:${await clientIp()}`;
  const emailKey = `login-email:${parsed.data.email}`;
  if (tooManyFailures(ipKey, 20) || tooManyFailures(emailKey, 5)) {
    return { error: "অনেকবার ভুল চেষ্টা হয়েছে। ১৫ মিনিট পর আবার চেষ্টা করুন।", email };
  }

  const admin = await prisma.adminUser.findUnique({ where: { email: parsed.data.email } });
  const valid = await bcrypt.compare(parsed.data.password, admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !valid) {
    recordFailure(ipKey, LOCKOUT_MS);
    recordFailure(emailKey, LOCKOUT_MS);
    // Wrong password on a real account: worth showing the main admin
    if (admin) {
      await logActivity(admin, { action: "auth.login_failed", section: "auth", summary: "ভুল password দিয়ে login-এর চেষ্টা" });
    }
    return { error: "Email অথবা password ভুল", email };
  }
  if (!admin.isActive) {
    await logActivity(admin, { action: "auth.login_blocked", section: "auth", summary: "বন্ধ করা account দিয়ে login-এর চেষ্টা" });
    return { error: "এই account বন্ধ করা আছে। Main admin-এর সাথে যোগাযোগ করুন।", email };
  }

  clearFailures(emailKey);
  await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });
  await createSession(admin.id, admin.sessionVersion);
  await logActivity(admin, { action: "auth.login", section: "auth", summary: "Login করেছেন" });
  redirect(firstAllowedHref(admin) ?? "/admin/no-access");
}

export async function logout() {
  const admin = await getCurrentAdmin();
  if (admin) await logActivity(admin, { action: "auth.logout", section: "auth", summary: "Logout করেছেন" });
  await deleteSession();
  redirect("/admin/login");
}
