"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  ExternalLink,
  History,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlugZap,
  Settings,
  Tags,
  Users,
  UsersRound,
} from "lucide-react";
import { logout } from "@/app/admin/actions/auth";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { hasPermission, type Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export type NavInfo = {
  name: string;
  email: string;
  role: "OWNER" | "STAFF";
  permissions: string[];
  newInquiries: number;
};

const links: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  perm?: Permission;
  ownerOnly?: boolean;
  badge?: "inquiries";
}[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true, perm: "dashboard" },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList, perm: "orders" },
  { href: "/admin/customers", label: "Customers", icon: Users, perm: "customers" },
  { href: "/admin/inquiries", label: "Inquiries", icon: Inbox, perm: "inquiries", badge: "inquiries" },
  { href: "/admin/products", label: "Products", icon: Package, perm: "products" },
  { href: "/admin/categories", label: "Categories", icon: Tags, perm: "categories" },
  { href: "/admin/integrations", label: "Integrations", icon: PlugZap, perm: "integrations" },
  { href: "/admin/team", label: "Team", icon: UsersRound, ownerOnly: true },
  { href: "/admin/activity", label: "Activity history", icon: History, ownerOnly: true },
  // Everyone can open Settings to change their own password
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

function NavLinks({ info, onNavigate }: { info: NavInfo; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1" aria-label="Admin">
      {links
        .filter((l) => (l.ownerOnly ? info.role === "OWNER" : !l.perm || hasPermission(info, l.perm)))
        .map(({ href, label, icon: Icon, exact, badge }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold transition-colors",
                active ? "bg-white/15 text-white" : "text-white/70 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon className="size-4" />
              {label}
              {badge && info.newInquiries > 0 && (
                <span className="ml-auto rounded-full bg-aqua px-1.5 text-xs font-bold text-ocean-deep">
                  {info.newInquiries}
                </span>
              )}
            </Link>
          );
        })}
      <a
        href="/"
        target="_blank"
        className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-semibold text-white/70 hover:bg-white/10 hover:text-white"
      >
        <ExternalLink className="size-4" /> View website
      </a>
    </nav>
  );
}

function Account({ info: { name, email, role } }: { info: NavInfo }) {
  return (
    <div className="border-t border-white/10 pt-4">
      <p className="truncate text-sm font-semibold text-white">{name}</p>
      <p className="truncate text-xs text-white/60">{email}</p>
      <p className="text-xs font-semibold text-aqua">{role === "OWNER" ? "Main admin" : "Sub-admin"}</p>
      <form action={logout} className="mt-3">
        <button className="flex items-center gap-2 text-sm font-semibold text-white/70 hover:text-white">
          <LogOut className="size-4" /> Logout
        </button>
      </form>
    </div>
  );
}

function Brand() {
  return (
    <div className="mb-6 px-1">
      <p className="text-lg font-extrabold text-white">MM Swimming</p>
      <p className="text-xs font-semibold tracking-widest text-aqua uppercase">Admin Panel</p>
    </div>
  );
}

export function AdminSidebar({ info }: { info: NavInfo }) {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col bg-ocean-deep p-4 lg:flex print:hidden">
      <Brand />
      <NavLinks info={info} />
      <div className="mt-auto">
        <Account info={info} />
      </div>
    </aside>
  );
}

export function AdminMobileBar({ info }: { info: NavInfo }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="sticky top-0 z-30 flex items-center gap-3 bg-ocean-deep px-4 py-3 lg:hidden print:hidden">
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          className="grid size-9 place-items-center rounded-md bg-white/10 text-white"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </SheetTrigger>
        <SheetContent side="left" className="w-64 border-0 bg-ocean-deep p-4 text-white">
          <SheetTitle className="sr-only">Admin menu</SheetTitle>
          <Brand />
          <NavLinks info={info} onNavigate={() => setOpen(false)} />
          <div className="mt-auto">
            <Account info={info} />
          </div>
        </SheetContent>
      </Sheet>
      <p className="font-extrabold text-white">MM Swimming Admin</p>
    </div>
  );
}
