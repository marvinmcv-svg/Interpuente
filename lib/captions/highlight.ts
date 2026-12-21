/**
 * Highlights for live captions (shared by server and client, no server-only imports):
 * numbers, doses, dates and times by pattern; drug names, body parts and other
 * glossary terms by matching the published glossary.
 */
import { findLoose } from "@/lib/drills/text";

export type HighlightKind = "dose" | "time" | "date" | "number" | "drug" | "body" | "term";
export type Highlight = { start: number; end: number; kind: HighlightKind; termId?: string };

/** A glossary term with every surface form to look for. */
export type GlossaryMatcher = { id: string; kind: "drug" | "body" | "term"; forms: string[] };

type TermLike = {
  id: string;
  english: string;
  spanish: string;
  specialty: string | null;
  isAbbreviation: boolean;
  variants?: { es?: string[]; en?: string[]; regional?: Partial<Record<string, string>> } | null;
};

export function glossaryMatchers(terms: TermLike[]): GlossaryMatcher[] {
  return terms.map((t) => {
    const forms = new Set<string>([t.english, t.spanish]);
    for (const f of t.variants?.es ?? []) forms.add(f);
    for (const f of t.variants?.en ?? []) forms.add(f);
    for (const f of Object.values(t.variants?.regional ?? {})) if (f) forms.add(f);
    const kind = t.specialty === "pharmacy" && !t.isAbbreviation ? "drug" : t.specialty === "anatomy" ? "body" : "term";
    // Short abbreviations (e.g. "BP") only match in their exact case, handled by length here.
    return { id: t.id, kind, forms: [...forms].filter((f) => f && f.length >= 2) };
  });
}

const UNITS =
  "mg|mcg|µg|g|kg|ml|mL|cc|l|units?|unidades?|tablets?|tabletas?|pills?|pastillas?|capsules?|cápsulas?|drops?|gotas?|puffs?|inhalaciones|IU|UI|%";
const MONTHS =
  "january|february|march|april|may|june|july|august|september|october|november|december|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre";
const DAYS =
  "monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|miércoles|miercoles|jueves|viernes|sábado|sabado|domingo|today|tomorrow|yesterday|hoy|mañana|ayer";
const NUMBER_WORDS =
  "one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|hundred|once|twice|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|quince|veinte|treinta|cien|ciento";

const PATTERNS: { kind: HighlightKind; re: RegExp }[] = [
  { kind: "dose", re: new RegExp(`\\b\\d+(?:[.,]\\d+)?\\s?(?:${UNITS})(?![\\p{L}])`, "giu") },
  { kind: "time", re: /\b\d{1,2}:\d{2}(?:\s?[ap]\.?\s?m\.?)?|\b\d{1,2}\s?[ap]\.\s?m\.|\b\d{1,2}\s?(?:am|pm)\b|\ba las \d{1,2}(?::\d{2})?(?:\s?[ap]\.\s?m\.| de la (?:mañana|tarde|noche))?|\bat \d{1,2}(?::\d{2})?(?:\s?[ap]\.\s?m\.|\s?[ap]m\b| in the (?:morning|afternoon|evening)| at night)?(?=\W|$)/giu },
  {
    kind: "date",
    re: new RegExp(`\\b(?:${MONTHS})\\s\\d{1,2}(?:st|nd|rd|th)?\\b|\\b\\d{1,2}\\s(?:de\\s)?(?:${MONTHS})\\b|\\b\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?\\b|\\b(?:${DAYS})\\b`, "giu"),
  },
  { kind: "number", re: new RegExp(`\\b\\d+(?:[.,]\\d+)?\\b|\\b(?:${NUMBER_WORDS})\\b`, "giu") },
];

const overlaps = (a: Highlight, list: Highlight[]) => list.some((b) => a.start < b.end && b.start < a.end);

/** Non-overlapping highlights, in text order. Earlier rules win (dose > time > date > glossary > number). */
export function highlight(text: string, matchers: GlossaryMatcher[]): Highlight[] {
  const out: Highlight[] = [];
  const add = (h: Highlight) => {
    if (h.end > h.start && !overlaps(h, out)) out.push(h);
  };
  for (const p of PATTERNS.slice(0, 3)) {
    for (const m of text.matchAll(p.re)) add({ start: m.index!, end: m.index! + m[0].length, kind: p.kind });
  }
  // Longer forms first, so "high blood pressure" wins over "blood".
  const forms = matchers
    .flatMap((m) => m.forms.map((f) => ({ form: f, m })))
    .sort((a, b) => b.form.length - a.form.length);
  for (const { form, m } of forms) {
    let from = 0;
    for (let guard = 0; guard < 20; guard++) {
      const hit = findLoose(text, form, from);
      if (!hit) break;
      add({ start: hit[0], end: hit[1], kind: m.kind, termId: m.id });
      from = hit[1];
    }
  }
  for (const m of text.matchAll(PATTERNS[3]!.re)) add({ start: m.index!, end: m.index! + m[0].length, kind: "number" });
  return out.sort((a, b) => a.start - b.start);
}

/** Splits text into parts (plain or highlighted) for rendering. */
export function splitHighlights(text: string, hs: Highlight[]): { text: string; h: Highlight | null }[] {
  const parts: { text: string; h: Highlight | null }[] = [];
  let at = 0;
  for (const h of hs) {
    if (h.start > at) parts.push({ text: text.slice(at, h.start), h: null });
    parts.push({ text: text.slice(h.start, h.end), h });
    at = h.end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), h: null });
  return parts;
}

/** Best-effort English/Spanish guess, for providers that do not report the language. */
export function guessLanguage(text: string): "en" | "es" {
  const s = ` ${text.toLowerCase()} `;
  if (/[ñáéíóú¿¡]/.test(s)) return "es";
  const es = (s.match(/\s(el|la|los|las|de|que|y|en|un|una|es|por|con|para|me|mi|tengo|está|usted)\s/g) ?? []).length;
  const en = (s.match(/\s(the|of|and|to|in|is|you|it|for|with|my|have|are|your|this|i)\s/g) ?? []).length;
  return es > en ? "es" : "en";
}
