/** Lowercase and strip accents so "corazon" matches "corazón". */
export function normalize(s: string): string {
  return s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}
