import type { Metadata } from "next";
import "./admin-theme.css";

// Admin pages always read the login session, so they render per request
export const instant = false;

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="min-h-full flex-1 bg-background">{children}</div>;
}
