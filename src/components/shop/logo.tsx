import Link from "next/link";
import { cn } from "@/lib/utils";

/** Text logo with a pool-wave mark. Replace with an image logo when available. */
export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2.5", className)} aria-label="MM Swimming Pool Engineering home">
      <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden="true">
        <circle cx="20" cy="20" r="19" className={inverted ? "fill-white" : "fill-ocean"} />
        <circle cx="25.5" cy="11.5" r="3" className={inverted ? "fill-ocean" : "fill-aqua"} />
        <path
          d="M9 20.5c3.2-3.6 6.2-5.4 9.8-4.6l4.6 1.2"
          className={inverted ? "stroke-ocean" : "stroke-white"}
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M7 26c2.2 0 2.2-1.6 4.4-1.6S13.6 26 15.8 26s2.2-1.6 4.4-1.6 2.2 1.6 4.4 1.6 2.2-1.6 4.4-1.6S31.2 26 33.4 26"
          className={inverted ? "stroke-ocean" : "stroke-aqua"}
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M9 31c2.2 0 2.2-1.4 4.4-1.4S15.6 31 17.8 31s2.2-1.4 4.4-1.4 2.2 1.4 4.4 1.4 2.2-1.4 4.4-1.4"
          className={inverted ? "stroke-ocean/60" : "stroke-white/70"}
          strokeWidth="1.8"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <span className="leading-none">
        <span className={cn("block text-lg font-extrabold tracking-tight", inverted ? "text-white" : "text-ocean-deep")}>
          MM Swimming
        </span>
        <span className={cn("block text-[0.65rem] font-semibold tracking-[0.18em] uppercase", inverted ? "text-aqua" : "text-ocean")}>
          Pool Engineering
        </span>
      </span>
    </Link>
  );
}
