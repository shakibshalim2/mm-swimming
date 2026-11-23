import { whatsappLink } from "@/config/site";
import { WhatsAppIcon } from "./icons";

export function WhatsAppFloat() {
  return (
    <a
      href={whatsappLink("আসসালামু আলাইকুম, আমি একটি বিষয়ে জানতে চাই।")}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed right-4 bottom-4 z-30 grid size-14 place-items-center rounded-full bg-whatsapp text-white shadow-lg shadow-black/20 transition-transform hover:scale-105"
      aria-label="WhatsApp-এ মেসেজ দিন"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}
