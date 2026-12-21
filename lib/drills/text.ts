/** Text helpers shared by server and client (no server-only imports). */

/** Lowercase, strip accents and punctuation, collapse spaces. */
export function looseNormalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Finds `needle` in `haystack`, ignoring case, accents and punctuation, on word
 * boundaries. Returns [start, end) offsets in the original haystack, or null.
 */
export function findLoose(haystack: string, needle: string, from = 0): [number, number] | null {
  const target = looseNormalize(needle);
  if (!target) return null;
  // Build a normalized copy of haystack with a map back to original offsets.
  let norm = "";
  const map: number[] = [];
  let lastSpace = true;
  for (let i = 0; i < haystack.length; i++) {
    const base = haystack[i]!.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    if (/^[\p{L}\p{N}]+$/u.test(base)) {
      for (const c of base) {
        norm += c;
        map.push(i);
      }
      lastSpace = false;
    } else if (!lastSpace) {
      norm += " ";
      map.push(i);
      lastSpace = true;
    }
  }
  let idx = norm.indexOf(target);
  while (idx !== -1) {
    const startOk = idx === 0 || norm[idx - 1] === " ";
    const endIdx = idx + target.length;
    const endOk = endIdx === norm.length || norm[endIdx] === " ";
    if (startOk && endOk && map[idx]! >= from) {
      return [map[idx]!, map[endIdx - 1]! + 1];
    }
    idx = norm.indexOf(target, idx + 1);
  }
  return null;
}

export type Mark = { start: number; end: number; kind: string };

/** Splits text into plain and marked parts for highlighting (non-overlapping, in order). */
export function markSpans(text: string, spans: { text: string; kind: string }[]): { text: string; kind: string | null }[] {
  const marks: Mark[] = [];
  for (const s of spans) {
    if (!s.text.trim()) continue;
    let from = 0;
    let found = findLoose(text, s.text, from);
    // Skip positions already marked.
    while (found && marks.some((m) => found![0] < m.end && found![1] > m.start)) {
      from = found[1];
      found = findLoose(text, s.text, from);
    }
    if (found) marks.push({ start: found[0], end: found[1], kind: s.kind });
  }
  marks.sort((a, b) => a.start - b.start);
  const parts: { text: string; kind: string | null }[] = [];
  let pos = 0;
  for (const m of marks) {
    if (m.start > pos) parts.push({ text: text.slice(pos, m.start), kind: null });
    parts.push({ text: text.slice(m.start, m.end), kind: m.kind });
    pos = m.end;
  }
  if (pos < text.length) parts.push({ text: text.slice(pos), kind: null });
  return parts;
}
