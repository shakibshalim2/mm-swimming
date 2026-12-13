import { navItemFor } from "@/config/admin-nav";
import { moneyGuides } from "./money";
import { salesGuides } from "./sales";
import { shopGuides } from "./shop";
import type { AdminGuide } from "./types";
import { websiteGuides } from "./website";

export type { AdminGuide } from "./types";

const guides: Record<string, AdminGuide> = { ...salesGuides, ...moneyGuides, ...shopGuides, ...websiteGuides };

/** The guide for an admin path: its own if it has one, else its section's (e.g. an order page uses the Orders guide). */
export function guideFor(pathname: string): AdminGuide | undefined {
  return guides[pathname] ?? guides[navItemFor(pathname)?.href ?? ""];
}
