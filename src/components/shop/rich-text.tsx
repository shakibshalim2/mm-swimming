import { Fragment, type ReactNode } from "react";

/**
 * Renders simple Markdown-style product descriptions safely (no raw HTML):
 * "# Heading", "**bold**", "* item" / "- item" lists and paragraphs.
 */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i} className="font-semibold text-foreground">{part.slice(2, -2)}</strong>
    ) : (
      <Fragment key={i}>{part.replace(/\*\*/g, "")}</Fragment>
    ),
  );
}

export function RichText({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  let paragraph: string[] = [];

  const flushList = () => {
    if (!list.length) return;
    blocks.push(
      <ul key={`ul-${blocks.length}`} className="my-3 list-disc space-y-1 pl-5 marker:text-ocean">
        {list.map((item, i) => <li key={i}>{inline(item)}</li>)}
      </ul>,
    );
    list = [];
  };
  const flushParagraph = () => {
    if (!paragraph.length) return;
    blocks.push(<p key={`p-${blocks.length}`} className="my-3">{inline(paragraph.join(" "))}</p>);
    paragraph = [];
  };

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const bullet = line.match(/^[*\-•]\s+(.*)$/);
    if (!line) {
      flushList();
      flushParagraph();
    } else if (heading) {
      flushList();
      flushParagraph();
      blocks.push(
        <h3 key={`h-${blocks.length}`} className="mt-5 mb-2 text-lg font-bold text-ocean-deep first:mt-0">
          {inline(heading[1])}
        </h3>,
      );
    } else if (bullet) {
      flushParagraph();
      list.push(bullet[1]);
    } else {
      flushList();
      paragraph.push(line);
    }
  }
  flushList();
  flushParagraph();

  return <div className="font-bangla leading-relaxed text-foreground/85">{blocks}</div>;
}
