/** Admin panel language: Bangla (default) or English. Text is written inline as t("English", "বাংলা"). */
export type AdminLang = "bn" | "en";

export const ADMIN_LANG_COOKIE = "admin_lang";

export type T = (en: string, bn: string) => string;

export const parseAdminLang = (v?: string | null): AdminLang => (v === "en" ? "en" : "bn");

export const makeT =
  (lang: AdminLang): T =>
  (en, bn) =>
    lang === "en" ? en : bn;

/** A piece of text in both languages (used by config files such as the nav and page guides). */
export type Bi = { en: string; bn: string };

export const pick = (lang: AdminLang, text: Bi) => text[lang];
