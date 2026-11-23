import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Montserrat } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { site } from "@/config/site";
import "./globals.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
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
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "bn_BD",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b4f7c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" data-scroll-behavior="smooth" className={`${montserrat.variable} ${hind.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <Toaster position="top-center" richColors theme="light" />
      </body>
    </html>
  );
}
