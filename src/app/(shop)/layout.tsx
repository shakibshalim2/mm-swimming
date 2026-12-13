import { Suspense } from "react";
import { AnnouncementBar } from "@/components/shop/announcement-bar";
import { CartSheet } from "@/components/shop/cart-sheet";
import { ChatWidget } from "@/components/shop/chat/chat-widget";
import { Footer } from "@/components/shop/footer";
import { Header } from "@/components/shop/header";
import { LightOnly } from "@/components/shop/light-only";
import { WhatsAppFloat } from "@/components/shop/whatsapp-float";
import { TrackingScripts } from "@/components/tracking/tracking-scripts";

export default function ShopLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <LightOnly />
      <AnnouncementBar />
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <CartSheet />
      <WhatsAppFloat />
      <Suspense fallback={null}>
        <ChatWidget />
      </Suspense>
      <Suspense fallback={null}>
        <TrackingScripts />
      </Suspense>
    </>
  );
}
