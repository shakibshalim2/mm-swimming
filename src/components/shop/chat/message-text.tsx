import Link from "next/link";
import { Fragment } from "react";

/**
 * Renders the assistant's reply: **bold**, [links](/path), "- " bullets and line breaks.
 * Only links inside this site (or tel:/WhatsApp) become clickable.
 */
const TOKEN = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;

function safeHref(href: string) {
  return /^\/(?!\/)/.test(href) || href.startsWith("tel:") || href.startsWith("https://wa.me/") ? href : null;
}

function Inline({ text }: { text: string }) {
  return text.split(TOKEN).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const href = safeHref(link[2]);
      if (!href) return <Fragment key={i}>{link[1]}</Fragment>;
      return href.startsWith("/") ? (
        <Link key={i} href={href} className="font-semibold text-ocean underline underline-offset-2">
          {link[1]}
        </Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-ocean underline">
          {link[1]}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

export function MessageText({ text }: { text: string }) {
  const lines = text.split("\n").filter((l, i, a) => l.trim() || (i > 0 && a[i - 1].trim()));
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        const bullet = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)$/);
        return bullet ? (
          <p key={i} className="flex gap-1.5 pl-1">
            <span aria-hidden="true">•</span>
            <span><Inline text={bullet[1]} /></span>
          </p>
        ) : (
          <p key={i}>{line.trim() ? <Inline text={line.replace(/^#+\s*/, "")} /> : " "}</p>
        );
      })}
    </div>
  );
}
