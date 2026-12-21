import type { Stroke } from "@/db/schema";
import { strokesToPath } from "./render";
import { cn } from "@/lib/utils";

/** A saved symbol drawn as SVG (strokes in a 1000-unit box). */
export function SymbolGlyph({ strokes, label, className }: { strokes: Stroke[]; label: string; className?: string }) {
  return (
    <svg viewBox="0 0 1000 1000" role="img" aria-label={label} className={cn("size-20 rounded-xl bg-[#fffdf7] text-[#1f2a30]", className)}>
      <path d={strokesToPath(strokes)} fill="none" stroke="currentColor" strokeWidth={36} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
