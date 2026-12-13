"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, ExternalLink, Inbox, LayoutDashboard, LayoutGrid, LogOut, Package } from "lucide-react";
import { logout } from "@/app/admin/actions/auth";
import { LangSwitch, ThemeSwitch, useBi, useT } from "@/components/admin/prefs";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { adminNav, isNavActive, navItemFor, type AdminNavItem } from "@/config/admin-nav";
import { hasPermission, type Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export type NavInfo = {
  name: string;
  email: string;
  role: "OWNER" | "STAFF";
  permissions: string[];
  newInquiries: number;
};

const allowed = (info: NavInfo) => (l: Pick<AdminNavItem, "perm" | "ownerOnly">) =>
  l.ownerOnly ? info.role === "OWNER" : !l.perm || hasPermission(info, l.perm);

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return <span className="ml-auto self-center rounded-full bg-aqua px-1.5 text-xs leading-5 font-bold text-ocean-deep">{count > 99 ? "99+" : count}</span>;
}

function NavLinks({ info, onNavigate }: { info: NavInfo; onNavigate?: () => void }) {
  const pathname = usePathname();
  const bi = useBi();
  const t = useT();
  return (
    <nav className="space-y-5" aria-label="Admin">
      {adminNav.map((g) => {
        const items = g.items.filter(allowed(info));
        if (!items.length) return null;
        return (
          <div key={g.title.en}>
            <p className="mb-1.5 px-3 text-xs font-semibold tracking-wide text-white/45">{bi(g.title)}</p>
            <ul className="space-y-0.5">
              {items.map((l) => {
                const active = isNavActive(pathname, l);
                const Icon = l.icon;
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-start gap-3 rounded-xl px-3 py-2 transition-colors",
                        active ? "bg-white text-ocean-deep shadow-sm" : "text-white/80 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <Icon className={cn("mt-0.5 size-[18px] shrink-0", active ? "text-ocean" : "text-white/70 group-hover:text-white")} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{bi(l.label)}</span>
                        <span className={cn("block truncate font-bangla text-xs leading-snug", active ? "text-muted-foreground" : "text-white/50")}>{bi(l.hint)}</span>
                      </span>
                      {l.badge && <Badge count={info.newInquiries} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      <a href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-white/80 hover:bg-white/10 hover:text-white">
        <ExternalLink className="size-[18px]" /> {t("View website", "ওয়েবসাইট দেখুন")}
      </a>
    </nav>
  );
}

function Account({ info: { name, email, role } }: { info: NavInfo }) {
  const t = useT();
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-aqua font-bold text-ocean-deep">{name.slice(0, 1).toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{name}</p>
        <p className="truncate text-xs text-white/60" title={email}>
          {role === "OWNER" ? t("Main admin", "মূল অ্যাডমিন") : t("Sub-admin", "সাব-অ্যাডমিন")}
        </p>
      </div>
      <form action={logout}>
        <button className="grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white" aria-label={t("Sign out", "লগআউট")} title={t("Sign out", "লগআউট")}>
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}

function Brand() {
  const t = useT();
  return (
    <div className="flex items-center gap-2.5 px-1">
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg */}
      <img src="/icon.svg" alt="" className="size-9" />
      <div className="leading-tight">
        <p className="font-display text-lg font-bold text-white">MM Swimming</p>
        <p className="text-xs font-semibold text-aqua">{t("Admin Panel", "অ্যাডমিন প্যানেল")}</p>
      </div>
    </div>
  );
}

export function AdminSidebar({ info }: { info: NavInfo }) {
  return (
    <aside className="bg-water-deep sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto p-4 [scrollbar-width:thin] lg:flex xl:w-72 print:hidden">
      <Brand />
      <NavLinks info={info} />
      <div className="mt-auto">
        <Account info={info} />
      </div>
    </aside>
  );
}

/** Desktop: slim bar above every page with the language and theme switches. */
export function AdminTopBar() {
  const t = useT();
  const bi = useBi();
  const item = navItemFor(usePathname());
  return (
    <div className="sticky top-0 z-20 hidden h-14 items-center gap-3 border-b bg-background/85 px-6 backdrop-blur lg:flex xl:px-10 print:hidden">
      <p className="min-w-0 flex-1 truncate font-bangla text-sm text-muted-foreground">
        {item ? (
          <>
            <span className="font-semibold text-foreground">{bi(item.label)}</span>
            <span className="mx-2 text-border">/</span>
            {bi(item.hint)}
          </>
        ) : null}
      </p>
      <LangSwitch />
      <ThemeSwitch />
      <a href="/" target="_blank" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ocean ring-1 ring-border hover:bg-muted">
        <ExternalLink className="size-4" /> {t("Website", "ওয়েবসাইট")}
      </a>
    </div>
  );
}

/** Phone & tablet: app-style top bar + bottom tab bar; "More" opens every section. */
export function AdminMobileBar({ info }: { info: NavInfo }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const t = useT();
  const bi = useBi();
  const tabs = [
    { href: "/admin", label: t("Home", "হোম"), icon: LayoutDashboard, exact: true, perm: "dashboard" as Permission },
    { href: "/admin/orders", label: t("Orders", "অর্ডার"), icon: ClipboardList, perm: "orders" as Permission },
    { href: "/admin/products", label: t("Products", "প্রোডাক্ট"), icon: Package, perm: "products" as Permission },
    { href: "/admin/inquiries", label: t("Quotes", "কোটেশন"), icon: Inbox, perm: "inquiries" as Permission, badge: "inquiries" as const },
  ].filter(allowed(info));
  const current = navItemFor(pathname);

  return (
    <>
      <header className="bg-water-deep sticky top-0 z-30 flex items-center gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white lg:hidden print:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg */}
        <img src="/icon.svg" alt="" className="size-8" />
        <p className="font-display min-w-0 flex-1 truncate text-lg font-bold">{current ? bi(current.label) : t("Admin", "অ্যাডমিন")}</p>
        <LangSwitch tone="dark" />
        <ThemeSwitch tone="dark" />
      </header>

      <nav
        aria-label="Admin tabs"
        className="fixed inset-x-0 bottom-0 z-40 grid border-t bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(10_53_84/0.25)] backdrop-blur lg:hidden print:hidden"
        style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab) => {
          const active = isNavActive(pathname, tab);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex flex-col items-center gap-0.5 py-2 text-[0.7rem] font-semibold", active ? "text-ocean" : "text-muted-foreground")}
            >
              <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-shallow")}>
                <Icon className="size-5" />
              </span>
              {tab.label}
              {tab.badge && info.newInquiries > 0 && (
                <span className="absolute top-1 left-1/2 ml-2 rounded-full bg-sale px-1.5 text-[0.6rem] leading-4 font-bold text-white">{info.newInquiries}</span>
              )}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className={cn("flex flex-col items-center gap-0.5 py-2 text-[0.7rem] font-semibold", open ? "text-ocean" : "text-muted-foreground")}
        >
          <span className="grid h-7 w-12 place-items-center rounded-full">
            <LayoutGrid className="size-5" />
          </span>
          {t("More", "আরও")}
        </button>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="bg-water-deep w-[86vw] max-w-xs gap-5 overflow-y-auto border-0 p-4 text-white">
          <SheetTitle className="sr-only">{t("Admin menu", "অ্যাডমিন মেনু")}</SheetTitle>
          <Brand />
          <NavLinks info={info} onNavigate={() => setOpen(false)} />
          <div className="mt-auto">
            <Account info={info} />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
