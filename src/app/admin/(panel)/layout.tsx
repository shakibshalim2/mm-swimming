import { Suspense } from "react";
import { AdminMobileBar, AdminSidebar } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";

// Every admin page reads the login session, so navigations here wait for the server
export const instant = false;

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<PanelSkeleton />}>
      <Panel>{children}</Panel>
    </Suspense>
  );
}

async function Panel({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const newInquiries = hasPermission(admin, "inquiries") ? await prisma.inquiry.count({ where: { status: "NEW" } }) : 0;
  const info = { name: admin.name, email: admin.email, role: admin.role, permissions: admin.permissions, newInquiries };
  return (
    <div className="flex min-h-screen">
      <AdminSidebar info={info} />
      <div className="min-w-0 flex-1">
        <AdminMobileBar info={info} />
        <main className="mx-auto max-w-7xl p-4 md:p-6 lg:p-8 print:max-w-none print:p-0">{children}</main>
      </div>
    </div>
  );
}

function PanelSkeleton() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-60 bg-ocean-deep lg:block" />
      <div className="flex-1 space-y-4 p-8">
        <div className="h-8 w-48 animate-pulse rounded bg-muted" />
        <div className="h-64 animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}
