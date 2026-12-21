import { z } from "zod";

/** Page geometry: every pad page is 1000 × 1414 units (A-series proportions). */
export const PAGE_W = 1000;
export const PAGE_H = 1414;
export const EXAM_PAGES = 4;
export const PAGE_STYLES = ["blank", "lined", "two-column"] as const;
export type PageStyle = (typeof PAGE_STYLES)[number];

const Point = z.object({
  x: z.number().min(-50).max(PAGE_W + 50),
  y: z.number().min(-50).max(PAGE_H + 50),
  p: z.number().min(0).max(1),
  t: z.number().min(0).max(4 * 3600 * 1000),
});

export const StrokeSchema = z.object({
  id: z.string().min(1).max(40),
  tool: z.enum(["pen", "highlighter", "eraser"]),
  page: z.number().int().min(0).max(49),
  width: z.number().min(0.5).max(80).optional(),
  points: z.array(Point).min(1).max(5000),
  erasedAt: z.number().min(0).optional(),
});

export const PadSchema = z
  .object({
    mode: z.enum(["practice", "exam"]),
    pageStyle: z.enum(PAGE_STYLES),
    pageCount: z.number().int().min(1).max(50),
    strokes: z.array(StrokeSchema).max(5000),
    durationMs: z.number().int().min(0).max(4 * 3600 * 1000),
    drillType: z.string().max(40).nullable(),
    itemKey: z.string().max(120).nullable(),
  })
  .refine((p) => p.mode !== "exam" || (p.pageCount === EXAM_PAGES && p.pageStyle === "blank"), {
    message: "Exam mode uses exactly four blank pages",
  })
  .refine((p) => p.mode !== "exam" || p.strokes.every((s) => s.tool === "pen" && s.erasedAt === undefined), {
    message: "Exam mode allows one pen and no erasing",
  })
  .refine((p) => p.strokes.every((s) => s.page < p.pageCount), { message: "Stroke on a missing page" });

export type PadInput = z.infer<typeof PadSchema>;
