import type { PackVisual } from "../content/pack-schema";

/**
 * Gambar Writing Task 1 sebagai teks SVG/HTML murni, tanpa React, supaya aplikasi
 * web dan Android (Preact) memakai satu implementasi. Semua teks dari data
 * di-escape; warna teks mengikuti `currentColor` agar terbaca di mode gelap.
 */
const COLORS = ["#2f6fb3", "#d9822b", "#2e9a7b", "#b4455b", "#7a5bb5", "#8a8f3c", "#4a9fb8"];
const esc = (s: unknown) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const svg = (w: number, h: number, label: string, body: string) =>
  `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" style="width:100%;height:auto;max-height:32rem;font-family:inherit" fill="currentColor">${body}</svg>`;
const text = (x: number, y: number, s: string, o = "") =>
  `<text x="${x}" y="${y}" font-size="13" ${o}>${esc(s)}</text>`;

/** Memecah label panjang menjadi beberapa baris agar tidak keluar dari kotaknya. */
export function wrapLabel(s: string, max: number): string[] {
  const lines: string[] = [];
  for (const word of s.split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && `${last} ${word}`.length <= max) lines[lines.length - 1] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
}
const multiline = (x: number, y: number, lines: string[], o = "", size = 13) =>
  lines
    .map((l, i) => `<text x="${x}" y="${y + i * (size + 2)}" font-size="${size}" ${o}>${esc(l)}</text>`)
    .join("");

export function niceMax(max: number): number {
  if (max <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(max));
  return ([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((m) => m * p >= max) ?? 10) * p;
}

function legend(names: string[], y: number): string {
  let x = 60;
  let row = 0;
  return names
    .map((n, i) => {
      const w = 30 + n.length * 7.6;
      if (x + w > 710) {
        x = 60;
        row += 1;
      }
      const at = x;
      x += w;
      const yy = y + row * 20;
      return `<rect x="${at}" y="${yy - 10}" width="12" height="12" rx="2" fill="${COLORS[i % COLORS.length]}"/>${text(at + 18, yy, n)}`;
    })
    .join("");
}

function axisChart(v: Extract<PackVisual, { categories: string[] }>): string {
  const [left, right, top, bottom] = [64, 700, 34, 300];
  const max = niceMax(Math.max(...v.series.flatMap((s) => s.values)));
  const y = (n: number) => bottom - (n / max) * (bottom - top);
  const n = v.categories.length;
  const slot = (right - left) / n;
  let body = text(left, 18, v.unit, 'opacity="0.75"');
  for (let i = 0; i <= 5; i++) {
    const val = (max / 5) * i;
    body += `<line x1="${left}" x2="${right}" y1="${y(val)}" y2="${y(val)}" stroke="currentColor" stroke-opacity="${i ? 0.15 : 0.6}"/>`;
    body += text(left - 8, y(val) + 4, String(Number(val.toFixed(2))), 'text-anchor="end"');
  }
  v.categories.forEach((c, i) => {
    body += multiline(
      left + slot * (i + 0.5),
      bottom + 18,
      wrapLabel(c, Math.max(6, Math.floor(slot / 7.5))),
      'text-anchor="middle"',
      12,
    );
  });
  if (v.type === "bar") {
    const bw = Math.min(44, (slot * 0.8) / v.series.length);
    v.series.forEach((s, si) =>
      s.values.forEach((val, i) => {
        const x = left + slot * (i + 0.5) - (bw * v.series.length) / 2 + bw * si;
        body += `<rect x="${x}" y="${y(val)}" width="${bw - 2}" height="${bottom - y(val)}" fill="${COLORS[si]}"><title>${esc(`${s.name}, ${v.categories[i]}: ${val}`)}</title></rect>`;
        if (bw >= 20) body += `<text x="${x + bw / 2 - 1}" y="${y(val) - 4}" font-size="11" text-anchor="middle">${val}</text>`;
      }),
    );
  } else {
    const dash = ["", "8 4", "2 4", "10 3 2 3", "5 5"];
    v.series.forEach((s, si) => {
      const pts = s.values.map((val, i) => [left + slot * (i + 0.5), y(val), val] as const);
      body += `<polyline fill="none" stroke="${COLORS[si]}" stroke-width="3" stroke-dasharray="${dash[si]}" points="${pts.map(([a, b]) => `${a},${b}`).join(" ")}"/>`;
      body += pts
        .map(([a, b, val], i) => `<circle cx="${a}" cy="${b}" r="4" fill="${COLORS[si]}"><title>${esc(`${s.name}, ${v.categories[i]}: ${val}`)}</title></circle>`)
        .join("");
    });
  }
  body += legend(v.series.map((s) => s.name), 362);
  return svg(720, 400, v.title, body);
}

function pieChart(v: Extract<PackVisual, { type: "pie" }>): string {
  const names = [...new Set(v.charts.flatMap((c) => c.slices.map(([n]) => n)))];
  const w = 720 / v.charts.length;
  const r = Math.min(95, w / 2 - 28);
  let body = "";
  v.charts.forEach((c, ci) => {
    const [cx, cy] = [w * (ci + 0.5), 158];
    body += text(cx, 24, c.title, 'text-anchor="middle" font-weight="600"');
    const total = c.slices.reduce((n, [, x]) => n + x, 0);
    let a = -Math.PI / 2;
    for (const [name, val] of c.slices) {
      const b = a + (val / total) * Math.PI * 2;
      const p = (t: number, rr: number) => `${(cx + Math.cos(t) * rr).toFixed(1)} ${(cy + Math.sin(t) * rr).toFixed(1)}`;
      body += `<path d="M${cx} ${cy} L${p(a, r)} A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b, r)} Z" fill="${COLORS[names.indexOf(name) % COLORS.length]}" stroke="#fff" stroke-width="1.5"><title>${esc(`${name}: ${val}${v.unit}`)}</title></path>`;
      const [lx, ly] = p((a + b) / 2, r + 15).split(" ").map(Number);
      body += text(lx, ly + 4, `${val}${v.unit === "%" ? "%" : ""}`, 'text-anchor="middle"');
      a = b;
    }
  });
  body += legend(names, 300);
  return svg(720, 350, v.title, body);
}

function processDiagram(v: Extract<PackVisual, { type: "process" }>): string {
  const cols = 3;
  const [bw, gx] = [208, 34];
  const lines = v.steps.map((s) => wrapLabel(s, 27));
  const bh = Math.max(...lines.map((l) => l.length)) * 15 + 32;
  const rowH = bh + 34;
  const pos = v.steps.map((_, i) => {
    const row = Math.floor(i / cols);
    const k = i % cols;
    const col = row % 2 ? cols - 1 - k : k;
    return { x: 10 + col * (bw + gx), y: 10 + row * rowH };
  });
  const arrow = 'stroke="currentColor" stroke-width="2" fill="none" marker-end="url(#ujung)"';
  let body = '<defs><marker id="ujung" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>';
  v.steps.forEach((_, i) => {
    const p = pos[i];
    body += `<rect x="${p.x}" y="${p.y}" width="${bw}" height="${bh}" rx="8" fill="currentColor" fill-opacity="0.06" stroke="currentColor" stroke-opacity="0.45"/>`;
    body += text(p.x + 10, p.y + 18, String(i + 1), 'font-weight="700"');
    body += multiline(p.x + 28, p.y + 18, lines[i]);
    const q = pos[i + 1];
    if (!q) return;
    if (q.y !== p.y) body += `<path d="M${p.x + bw / 2} ${p.y + bh} V${q.y - 2}" ${arrow}/>`;
    else if (q.x > p.x) body += `<path d="M${p.x + bw} ${p.y + bh / 2} H${q.x - 2}" ${arrow}/>`;
    else body += `<path d="M${p.x} ${p.y + bh / 2} H${q.x + bw + 2}" ${arrow}/>`;
  });
  const h = 10 + Math.ceil(v.steps.length / cols) * rowH;
  if (v.cyclical) body += text(10, h + 12, `Stage ${v.steps.length} leads back to stage 1.`, 'font-style="italic"');
  return svg(714, h + (v.cyclical ? 24 : 0), v.title, body);
}

const MAP_FILL: Record<string, string> = {
  building: "#c9a27a",
  green: "#8fc28a",
  water: "#8dbfe6",
  road: "#a9adb5",
  path: "#d8cba8",
  parking: "#c3c7ce",
  open: "#e9e2c4",
};
function mapDiagram(v: Extract<PackVisual, { type: "map" }>): string {
  const S = 7;
  const order = ["green", "open", "water", "road", "path", "parking", "building"];
  let body = "";
  v.maps.forEach((m, mi) => {
    const oy = mi * (70 * S + 44) + 30;
    body += text(0, oy - 10, m.title, 'font-weight="700"');
    body += `<rect x="0" y="${oy}" width="${100 * S}" height="${70 * S}" fill="#f4f1e6" stroke="#777"/>`;
    const fs = [...m.features].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    for (const f of fs)
      body += `<rect x="${f.x * S}" y="${oy + f.y * S}" width="${Math.min(f.w, 100 - f.x) * S}" height="${Math.min(f.h, 70 - f.y) * S}" fill="${MAP_FILL[f.kind]}" stroke="#666" stroke-width="1"/>`;
    for (const f of fs) {
      const [w, h] = [Math.min(f.w, 100 - f.x) * S, Math.min(f.h, 70 - f.y) * S];
      const upright = h > w * 1.6 && w < 60;
      const lines = wrapLabel(f.label, Math.max(5, Math.floor((upright ? h : w) / 6.6)));
      const [cx, cy] = [f.x * S + w / 2, oy + f.y * S + h / 2];
      body += `<g fill="#1a1a1a"${upright ? ` transform="rotate(-90 ${cx} ${cy})"` : ""}>${multiline(cx, cy + 4 - ((lines.length - 1) * 14) / 2, lines, 'text-anchor="middle"', 12)}</g>`;
    }
    body += `<g fill="#1a1a1a"><path d="M${100 * S - 18} ${oy + 30} l-6 0 l6 -18 l6 18z"/><text x="${100 * S - 18}" y="${oy + 44}" font-size="12" text-anchor="middle">N</text></g>`;
  });
  return svg(100 * S, v.maps.length * (70 * S + 44), v.title, body).replace("max-height:32rem;", "");
}

function table(v: Extract<PackVisual, { type: "table" }>): string {
  const cell = 'style="border:1px solid color-mix(in srgb,currentColor 25%,transparent);padding:.5rem;text-align:left"';
  return `<div style="overflow-x:auto" tabindex="0" role="region" aria-label="${esc(v.title)}"><table style="border-collapse:collapse;width:100%;font-size:.875rem"><thead><tr>${v.headers.map((h) => `<th scope="col" ${cell}>${esc(h)}</th>`).join("")}</tr></thead><tbody>${v.rows
    .map((r) => `<tr>${r.map((c, i) => (i ? `<td ${cell}>${esc(c)}</td>` : `<th scope="row" ${cell}>${esc(c)}</th>`)).join("")}</tr>`)
    .join("")}</tbody></table></div>`;
}

export function renderTaskVisual(v: PackVisual): string {
  const body =
    v.type === "table"
      ? table(v)
      : v.type === "pie"
        ? pieChart(v)
        : v.type === "process"
          ? processDiagram(v)
          : v.type === "map"
            ? mapDiagram(v)
            : axisChart(v);
  return `<figure style="margin:0"><figcaption style="font-weight:600;margin-bottom:.5rem">${esc(v.title)}</figcaption>${body}</figure>`;
}
