import "server-only";
import { cookies } from "next/headers";
import { ADMIN_LANG_COOKIE, makeT, parseAdminLang } from "@/lib/admin-i18n";

/** The language the signed-in admin picked (cookie), Bangla by default. */
export async function getAdminLang() {
  return parseAdminLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
}

/** Server components: const t = await getT(); t("Orders", "অর্ডার") */
export async function getT() {
  return makeT(await getAdminLang());
}
