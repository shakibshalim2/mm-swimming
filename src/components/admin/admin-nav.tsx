"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  Boxes,
  CircleHelp,
  Star,
  Sparkles,
  ChartPie,
  ClipboardList,
  ExternalLink,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Megaphone,
  Package,
  PlugZap,
  Settings,
  Tags,
  TicketPercent,
  TrendingUp,
  Users,
  UsersRound,
  Wallet, MessageSquareMore, MessageSquareText } from "lucide-react";
import { logout } from "@/app/admin/actions/auth";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { hasPermission, type Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export type NavInfo = {
  name: string;
  email: string;
  role: "OWNER" | "STAFF";
  permissions: string[];
  newInquiries: number;
};

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  perm?: Permission;
  ownerOnly?: boolean;
  badge?: "inquiries";
};

const groups: { title: string; items: NavItem[] }[] = [
  {
    title: "বিক্রি",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, perm: "dashboard" },
      { href: "/admin/overview", label: "Order Overview", icon: ChartPie, perm: "dashboard" },
      { href: "/admin/orders", label: "Orders", icon: ClipboardList, perm: "orders" },
      { href: "/admin/customers", label: "Customers", icon: Users, perm: "customers" },
      { href: "/admin/inquiries", label: "Inquiries", icon: Inbox, perm: "inquiries", badge: "inquiries" },
    ],
  },
  {
    title: "হিসাব ও মার্কেটিং",
    items: [
      { href: "/admin/profit", label: "Profit & Loss", icon: TrendingUp, perm: "profit" },
      { href: "/admin/ads", label: "Meta Ads", icon: Megaphone, perm: "ads" },
      { href: "/admin/ad-spends", label: "Ad Spends", icon: Wallet, perm: "ads" },
      { href: "/admin/steadfast-payments", label: "Steadfast Payments", icon: Banknote, perm: "profit" },
      { href: "/admin/ai-report", label: "AI Report", icon: Sparkles, perm: "profit" },
    ],
  },
  {
    title: "শপ",
    items: [
      { href: "/admin/products", label: "Products", icon: Package, perm: "products" },
      { href: "/admin/inventory", label: "Inventory", icon: Boxes, perm: "products" },
      { href: "/admin/categories", label: "Categories", icon: Tags, perm: "categories" },
      { href: "/admin/coupons", label: "Coupons", icon: TicketPercent, perm: "products" },
      { href: "/admin/reviews", label: "Reviews", icon: MessageSquareText, perm: "reviews" },
    ],
  },
  {
    title: "ওয়েবসাইট",
    items: [
      { href: "/admin/pages", label: "Pages & Photos", icon: FileText, perm: "pages" },
      { href: "/admin/testimonials", label: "Testimonials", icon: Star, perm: "pages" },
      { href: "/admin/faq", label: "FAQ", icon: CircleHelp, perm: "pages" },
      // Everyone can open Settings to change their own password
      { href: "/admin/settings", label: "Settings", icon: Settings },
      { href: "/admin/sms", label: "SMS", icon: MessageSquareMore, perm: "sms" },
      { href: "/admin/integrations", label: "Integrations", icon: PlugZap, perm: "integrations" },
    ],
  },
  {
    title: "টিম",
    items: [
      { href: "/admin/team", label: "Team", icon: UsersRound, ownerOnly: true },
      { href: "/admin/activity", label: "Activity history", icon: History, ownerOnly: true },
    ],
  },
];

const allowed = (info: NavInfo) => (l: NavItem) => (l.ownerOnly ? info.role === "OWNER" : !l.perm || hasPermission(info, l.perm));
const isActive = (pathname: string, l: NavItem) => (l.exact ? pathname === l.href : pathname.startsWith(l.href));

function Badge({ count }: { count: number }) {
  if (count <= 0) return null;
  return <span className="ml-auto rounded-full bg-aqua px-1.5 text-xs leading-5 font-bold text-ocean-deep">{count > 99 ? "99+" : count}</span>;
}

function NavLinks({ info, onNavigate }: { info: NavInfo; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-5" aria-label="Admin">
      {groups.map((g) => {
        const items = g.items.filter(allowed(info));
        if (!items.length) return null;
        return (
          <div key={g.title}>
            <p className="mb-1.5 px-3 text-xs font-semibold text-white/45">{g.title}</p>
            <ul className="space-y-0.5">
              {items.map((l) => {
                const active = isActive(pathname, l);
                const Icon = l.icon;
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                        active ? "bg-white text-ocean-deep shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white",
                      )}
                    >
                      <Icon className={cn("size-[18px]", active ? "text-ocean" : "")} />
                      {l.label}
                      {l.badge && <Badge count={info.newInquiries} />}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      <a
        href="/"
        target="_blank"
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"
      >
        <ExternalLink className="size-[18px]" /> View website
      </a>
    </nav>
  );
}

function Account({ info: { name, email, role } }: { info: NavInfo }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-aqua font-bold text-ocean-deep">{name.slice(0, 1).toUpperCase()}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-white">{name}</p>
        <p className="truncate text-xs text-white/60" title={email}>
          {role === "OWNER" ? "Main admin" : "Sub-admin"}
        </p>
      </div>
      <form action={logout}>
        <button className="grid size-9 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white" aria-label="Logout" title="Logout">
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2.5 px-1">
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg */}
      <img src="/icon.svg" alt="" className="size-9" />
      <div className="leading-tight">
        <p className="font-display text-lg font-bold text-white">MM Swimming</p>
        <p className="text-xs font-semibold text-aqua">Admin Panel</p>
      </div>
    </div>
  );
}

export function AdminSidebar({ info }: { info: NavInfo }) {
  return (
    <aside className="bg-water-deep sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-6 overflow-y-auto p-4 lg:flex xl:w-72 print:hidden">
      <Brand />
      <NavLinks info={info} />
      <div className="mt-auto">
        <Account info={info} />
      </div>
    </aside>
  );
}

/** Title of the current admin page for the phone app bar. */
function currentLabel(pathname: string): string {
  const items = groups.flatMap((g) => g.items);
  return items.find((l) => isActive(pathname, l) && l.href !== "/admin")?.label ?? (pathname === "/admin" ? "Dashboard" : "Admin");
}

/** Phone & tablet: app-style top bar + bottom tab bar; "More" opens every section. */
export function AdminMobileBar({ info }: { info: NavInfo }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const tabs = [
    { href: "/admin", label: "Home", icon: LayoutDashboard, exact: true, perm: "dashboard" as Permission },
    { href: "/admin/orders", label: "Orders", icon: ClipboardList, perm: "orders" as Permission },
    { href: "/admin/products", label: "Products", icon: Package, perm: "products" as Permission },
    { href: "/admin/inquiries", label: "Inquiries", icon: Inbox, perm: "inquiries" as Permission, badge: "inquiries" as const },
  ].filter(allowed(info));

  return (
    <>
      <header className="bg-water-deep sticky top-0 z-30 flex items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-white lg:hidden print:hidden">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static svg */}
        <img src="/icon.svg" alt="" className="size-8" />
        <p className="font-display min-w-0 flex-1 truncate text-lg font-bold">{currentLabel(pathname)}</p>
        <a href="/" target="_blank" className="grid size-9 place-items-center rounded-full bg-white/10" aria-label="View website">
          <ExternalLink className="size-4" />
        </a>
      </header>

      <nav
        aria-label="Admin tabs"
        className="fixed inset-x-0 bottom-0 z-40 grid border-t bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(10_53_84/0.25)] backdrop-blur lg:hidden print:hidden"
        style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}
      >
        {tabs.map((t) => {
          const active = isActive(pathname, t);
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex flex-col items-center gap-0.5 py-2 text-[0.7rem] font-semibold", active ? "text-ocean" : "text-muted-foreground")}
            >
              <span className={cn("grid h-7 w-12 place-items-center rounded-full transition-colors", active && "bg-shallow")}>
                <Icon className="size-5" />
              </span>
              {t.label}
              {t.badge && info.newInquiries > 0 && (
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
          More
        </button>
      </nav>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="bg-water-deep w-[84vw] max-w-xs gap-5 overflow-y-auto border-0 p-4 text-white">
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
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
