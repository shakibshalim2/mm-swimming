"use server";

import { cookies } from "next/headers";
import { ADMIN_LANG_COOKIE, parseAdminLang } from "@/lib/admin-i18n";

/** Remember the admin panel language. Only a display preference, so no login is needed (the login page has the switch too). */
export async function setAdminLang(lang: string) {
  (await cookies()).set(ADMIN_LANG_COOKIE, parseAdminLang(lang), {
    path: "/admin",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
}
