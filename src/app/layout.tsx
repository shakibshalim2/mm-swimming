import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Hind_Siliguri } from "next/font/google";
import Script from "next/script";
import { Toaster } from "@/components/ui/sonner";
import { site } from "@/config/site";
import { baseOpenGraph } from "@/lib/seo";
import "./globals.css";

// Headings: Anek Bangla (matching Bangla + Latin, narrow width axis). Body: Hind Siliguri.
const anek = Anek_Bangla({
  variable: "--font-anek",
  subsets: ["bengali", "latin"],
  axes: ["wdth"],
  display: "swap",
});

const hind = Hind_Siliguri({
  variable: "--font-hind",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} | Swimming Pool, Fountain & Water Solution`,
    template: `%s | ${site.shortName}`,
  },
  description: site.seoDescription,
  applicationName: site.name,
  keywords: [...site.keywords],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  publisher: site.name,
  category: "business",
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: baseOpenGraph,
  twitter: { card: "summary_large_image", title: site.name, description: site.seoDescription },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  // Google Search Console → "HTML tag" method: put the content value in GOOGLE_SITE_VERIFICATION
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = {
  themeColor: "#0b6fb3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" suppressHydrationWarning data-scroll-behavior="smooth" className={`${anek.variable} ${hind.variable} h-full antialiased`}>
      <head>
        {/* Admin dark mode (saved per browser by the admin theme switch), applied before the first paint */}
        <Script id="admin-theme" strategy="beforeInteractive">
          {`try{if(location.pathname.indexOf("/admin")===0&&localStorage.getItem("mm-admin-theme")==="dark"){var h=document.documentElement;h.classList.add("dark");h.style.colorScheme="dark"}}catch(e){}`}
        </Script>
      </head>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster position="top-center" richColors theme="light" />
      </body>
    </html>
  );
}
