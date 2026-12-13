import type { Bi } from "@/lib/admin-i18n";

/** The "how to use" box at the top of an admin page */
export type AdminGuide = {
  what: Bi;
  steps: { en: string[]; bn: string[] };
};
