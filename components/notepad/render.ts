import type { Stroke } from "@/db/schema";
import { PAGE_H, PAGE_W, type PageStyle } from "@/lib/notes/pad-schema";

export const INK = "#1f2a30";
export const HIGHLIGHT = "rgba(255, 200, 0, 0.38)";
export const BASE_WIDTH = { pen: 3, highlighter: 22, eraser: 0 } as const;

/** Paper background: blank, lined, or two columns (numbers go on the right). */
export function drawBackground(ctx: CanvasRenderingContext2D, style: PageStyle, scale: number) {
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, PAGE_W * scale, PAGE_H * scale);
  ctx.lineWidth = Math.max(1, scale * 1.5);
  if (style === "lined") {
    ctx.strokeStyle = "#cfe3f2";
    for (let y = 120; y < PAGE_H - 40; y += 60) {
      ctx.beginPath();
      ctx.moveTo(40 * scale, y * scale);
      ctx.lineTo((PAGE_W - 40) * scale, y * scale);
      ctx.stroke();
    }
  } else if (style === "two-column") {
    ctx.strokeStyle = "#e9b8b8";
    ctx.beginPath();
    ctx.moveTo((PAGE_W * 0.62) * scale, 40 * scale);
    ctx.lineTo((PAGE_W * 0.62) * scale, (PAGE_H - 40) * scale);
    ctx.stroke();
  }
}

/**
 * Draws a stroke, optionally only the part written by time `atT` (ms).
 * Erased strokes disappear from the moment they were erased.
 */
export function drawStroke(ctx: CanvasRenderingContext2D, s: Stroke, scale: number, atT?: number) {
  if (s.tool === "eraser") return;
  if (s.erasedAt !== undefined && (atT === undefined || s.erasedAt <= atT)) return;
  const pts = atT === undefined ? s.points : s.points.filter((p) => p.t <= atT);
  if (pts.length === 0) return;
  const base = s.width ?? BASE_WIDTH[s.tool];
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (s.tool === "highlighter") {
    ctx.strokeStyle = HIGHLIGHT;
    ctx.lineWidth = base * scale;
    ctx.beginPath();
    ctx.moveTo(pts[0]!.x * scale, pts[0]!.y * scale);
    for (const p of pts.slice(1)) ctx.lineTo(p.x * scale, p.y * scale);
    if (pts.length === 1) ctx.lineTo(pts[0]!.x * scale + 0.1, pts[0]!.y * scale);
    ctx.stroke();
    return;
  }
  ctx.strokeStyle = INK;
  if (pts.length === 1) {
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(pts[0]!.x * scale, pts[0]!.y * scale, (base * (0.5 + pts[0]!.p)) * scale * 0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  // Pressure-sensitive width, segment by segment.
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    ctx.lineWidth = base * (0.5 + (a.p + b.p) / 2) * scale;
    ctx.beginPath();
    ctx.moveTo(a.x * scale, a.y * scale);
    ctx.lineTo(b.x * scale, b.y * scale);
    ctx.stroke();
  }
}

export function renderPage(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  page: number,
  style: PageStyle,
  scale: number,
  atT?: number,
) {
  drawBackground(ctx, style, scale);
  // Highlighter first so ink stays readable on top of it.
  for (const s of strokes) if (s.page === page && s.tool === "highlighter") drawStroke(ctx, s, scale, atT);
  for (const s of strokes) if (s.page === page && s.tool === "pen") drawStroke(ctx, s, scale, atT);
}

/** True if (x, y) is within `r` page units of the stroke. */
export function hitStroke(s: Stroke, x: number, y: number, r: number): boolean {
  const pts = s.points;
  const rr = r + (s.width ?? BASE_WIDTH[s.tool]) / 2;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    if ((a.x - x) ** 2 + (a.y - y) ** 2 <= rr * rr) return true;
    const b = pts[i + 1];
    if (!b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = dx * dx + dy * dy;
    if (len === 0) continue;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / len));
    if ((a.x + t * dx - x) ** 2 + (a.y + t * dy - y) ** 2 <= rr * rr) return true;
  }
  return false;
}

/** Renders one page to an image (for notes checks and PDF export). */
export async function pageToBlob(
  strokes: Stroke[],
  page: number,
  style: PageStyle,
  width = 1240,
  type: "image/png" | "image/jpeg" = "image/jpeg",
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const scale = width / PAGE_W;
  canvas.width = width;
  canvas.height = Math.round(PAGE_H * scale);
  renderPage(canvas.getContext("2d")!, strokes, page, style, scale);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("render failed"))), type, 0.9),
  );
}

export function pageToDataUrl(strokes: Stroke[], page: number, style: PageStyle, width = 1240): string {
  const canvas = document.createElement("canvas");
  const scale = width / PAGE_W;
  canvas.width = width;
  canvas.height = Math.round(PAGE_H * scale);
  renderPage(canvas.getContext("2d")!, strokes, page, style, scale);
  return canvas.toDataURL("image/jpeg", 0.9);
}

/** Exports all pages as an A4 PDF (pages share the A-series 1:√2 proportion). */
export async function exportPdf(strokes: Stroke[], pageCount: number, style: PageStyle, filename: string) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();
  for (let p = 0; p < pageCount; p++) {
    if (p > 0) doc.addPage();
    doc.addImage(pageToDataUrl(strokes, p, style), "JPEG", 0, 0, w, h);
  }
  doc.save(filename);
}

/** SVG path data for a symbol (strokes in a 1000-unit box). */
export function strokesToPath(strokes: Stroke[]): string {
  return strokes
    .filter((s) => s.tool !== "eraser" && s.erasedAt === undefined)
    .map((s) => {
      const [first, ...rest] = s.points;
      if (!first) return "";
      return `M${first.x.toFixed(0)} ${first.y.toFixed(0)}` + (rest.length ? rest.map((p) => `L${p.x.toFixed(0)} ${p.y.toFixed(0)}`).join("") : "l0.1 0");
    })
    .join("");
}
