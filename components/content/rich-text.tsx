import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Lightweight renderer for lesson prose stored as plain strings in content
 * JSON. Deliberately tiny (no markdown dependency) and only understands what
 * content authors are told about in the authoring guide:
 *
 * - blank line            → new paragraph
 * - "- " / "• " lines     → bullet list
 * - "a. " / "b) " lines   → lettered list (a., b., c. …)
 * - "1. " / "2) " lines   → numbered list
 * - **bold**
 * - URLs and bare domains (www.ielts.org, plti.co.id) → orange external link
 *
 * Everything is rendered as React text nodes — never dangerouslySetInnerHTML —
 * so content strings can't inject markup.
 */

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "ul"; items: string[] }
  | { kind: "ol-alpha"; items: string[]; start: number }
  | { kind: "ol-num"; items: string[]; start: number };

const BULLET_RE = /^\s*[-•]\s+(.*)$/;
const ALPHA_RE = /^\s*([a-z])[.)]\s+(.*)$/;
const NUM_RE = /^\s*(\d{1,2})[.)]\s+(.*)$/;

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of text.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    let current: Block | null = null;
    for (const raw of chunk.split("\n")) {
      const line = raw.trimEnd();
      if (!line.trim()) continue;
      const bullet = BULLET_RE.exec(line);
      const alpha = ALPHA_RE.exec(line);
      const num = NUM_RE.exec(line);
      if (bullet) {
        if (current?.kind !== "ul") blocks.push((current = { kind: "ul", items: [] }));
        current.items.push(bullet[1]);
      } else if (alpha) {
        if (current?.kind !== "ol-alpha") {
          const start = alpha[1].charCodeAt(0) - 96;
          blocks.push((current = { kind: "ol-alpha", items: [], start }));
        }
        current.items.push(alpha[2]);
      } else if (num) {
        if (current?.kind !== "ol-num") {
          blocks.push((current = { kind: "ol-num", items: [], start: Number(num[1]) }));
        }
        current.items.push(num[2]);
      } else {
        if (current?.kind !== "p") blocks.push((current = { kind: "p", lines: [] }));
        current.lines.push(line.trim());
      }
    }
  }
  return blocks;
}

const LINK_RE =
  /\b(?:https?:\/\/[^\s<>()]+|www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>()]*)?|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|edu|gov|io|co\.id|ac\.id|go\.id|or\.id|co\.uk|ac\.uk|gov\.au|edu\.au)(?:\/[^\s<>()]*)?)/gi;

function trimTrailingPunct(url: string): [string, string] {
  const m = /[.,;:!?]+$/.exec(url);
  return m ? [url.slice(0, -m[0].length), m[0]] : [url, ""];
}

function renderLinks(text: string, keyPrefix: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK_RE)) {
    const idx = match.index ?? 0;
    const [url, trailing] = trimTrailingPunct(match[0]);
    if (idx > last) out.push(text.slice(last, idx));
    const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    out.push(
      <a
        key={`${keyPrefix}-l${idx}`}
        href={href}
        target="_blank"
        rel="noreferrer"
        className="text-link-accent font-medium underline-offset-2 hover:underline"
      >
        {url.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
      </a>,
    );
    if (trailing) out.push(trailing);
    last = idx + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function renderInline(text: string, keyPrefix = "t"): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).flatMap<ReactNode>((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return [
        <strong key={`${keyPrefix}-b${i}`} className="text-foreground font-semibold">
          {renderLinks(part.slice(2, -2), `${keyPrefix}-b${i}`)}
        </strong>,
      ];
    }
    return renderLinks(part, `${keyPrefix}-${i}`);
  });
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const blocks = parseBlocks(text);
  return (
    <div className={cn("space-y-3 leading-relaxed", className)}>
      {blocks.map((b, bi) => {
        if (b.kind === "p") {
          return (
            <p key={bi}>
              {b.lines.map((l, li) => (
                <Fragment key={li}>
                  {li > 0 ? <br /> : null}
                  {renderInline(l, `${bi}-${li}`)}
                </Fragment>
              ))}
            </p>
          );
        }
        if (b.kind === "ul") {
          return (
            <ul key={bi} className="marker:text-brand-teal list-disc space-y-1 pl-5">
              {b.items.map((it, ii) => (
                <li key={ii}>{renderInline(it, `${bi}-${ii}`)}</li>
              ))}
            </ul>
          );
        }
        return (
          <ol
            key={bi}
            start={b.start}
            className={cn(
              "marker:text-muted-foreground space-y-1 pl-6 marker:font-medium",
              b.kind === "ol-alpha" ? "list-[lower-alpha]" : "list-decimal",
            )}
          >
            {b.items.map((it, ii) => (
              <li key={ii} className="pl-1">
                {renderInline(it, `${bi}-${ii}`)}
              </li>
            ))}
          </ol>
        );
      })}
    </div>
  );
}
