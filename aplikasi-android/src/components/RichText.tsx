import { Fragment, type ComponentChildren } from "preact";
import { cx } from "./ui";

// Porting ../components/content/rich-text.tsx: paragraf, daftar (- • a. 1.),
// **tebal**, dan tautan. Semua dirender sebagai teks (tanpa innerHTML).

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
    let cur: Block | null = null;
    for (const raw of chunk.split("\n")) {
      const line = raw.trimEnd();
      if (!line.trim()) continue;
      const b = BULLET_RE.exec(line);
      const a = ALPHA_RE.exec(line);
      const n = NUM_RE.exec(line);
      if (b) {
        if (cur?.kind !== "ul") blocks.push((cur = { kind: "ul", items: [] }));
        cur.items.push(b[1]);
      } else if (a) {
        if (cur?.kind !== "ol-alpha") blocks.push((cur = { kind: "ol-alpha", items: [], start: a[1].charCodeAt(0) - 96 }));
        cur.items.push(a[2]);
      } else if (n) {
        if (cur?.kind !== "ol-num") blocks.push((cur = { kind: "ol-num", items: [], start: Number(n[1]) }));
        cur.items.push(n[2]);
      } else {
        if (cur?.kind !== "p") blocks.push((cur = { kind: "p", lines: [] }));
        cur.lines.push(line.trim());
      }
    }
  }
  return blocks;
}

const LINK_RE =
  /\b(?:https?:\/\/[^\s<>()]+|www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<>()]*)?|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|org|net|edu|gov|io|co\.id|ac\.id|go\.id|or\.id|co\.uk|ac\.uk|gov\.au|edu\.au)(?:\/[^\s<>()]*)?)/gi;

function links(text: string): ComponentChildren[] {
  const out: ComponentChildren[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    const idx = m.index ?? 0;
    const trail = /[.,;:!?]+$/.exec(m[0]);
    const url = trail ? m[0].slice(0, -trail[0].length) : m[0];
    if (idx > last) out.push(text.slice(last, idx));
    const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    out.push(
      <a href={href} target="_blank" rel="noreferrer" class="font-medium text-ox-3 underline underline-offset-2">
        {url.replace(/^https?:\/\//i, "").replace(/\/$/, "")}
      </a>,
    );
    if (trail) out.push(trail[0]);
    last = idx + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
          <strong key={i}>{links(part.slice(2, -2))}</strong>
        ) : (
          <Fragment key={i}>{links(part)}</Fragment>
        ),
      )}
    </>
  );
}

export function RichText({ text, class: cls }: { text: string; class?: string }) {
  const blocks = parseBlocks(text);
  return (
    <div class={cx("space-y-3", cls)}>
      {blocks.map((b, bi) => {
        if (b.kind === "p")
          return (
            <p key={bi}>
              {b.lines.map((l, li) => (
                <Fragment key={li}>
                  {li > 0 ? <br /> : null}
                  <Inline text={l} />
                </Fragment>
              ))}
            </p>
          );
        if (b.kind === "ul")
          return (
            <ul key={bi} class="list-disc space-y-1.5 pl-5 marker:text-gold">
              {b.items.map((it, ii) => (
                <li key={ii}>
                  <Inline text={it} />
                </li>
              ))}
            </ul>
          );
        return (
          <ol
            key={bi}
            start={b.start}
            class={cx("space-y-1.5 pl-6 marker:font-semibold marker:text-ox", b.kind === "ol-alpha" ? "list-[lower-alpha]" : "list-decimal")}
          >
            {b.items.map((it, ii) => (
              <li key={ii}>
                <Inline text={it} />
              </li>
            ))}
          </ol>
        );
      })}
    </div>
  );
}
