import { z } from "zod";

/** Minimal RFC 4180 CSV parser (quotes, escaped quotes, CRLF). Returns objects keyed by header. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i]!;
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length) {
    row.push(field);
    rows.push(row);
  }
  const nonEmpty = rows.filter((r) => r.some((f) => f.trim() !== ""));
  const [header, ...body] = nonEmpty;
  if (!header) return [];
  const keys = header.map((h) => h.trim().toLowerCase());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? "").trim()])));
}

const bool = z.preprocess(
  (v) => (typeof v === "string" ? ["true", "1", "yes", "y", "x"].includes(v.toLowerCase()) : v),
  z.boolean(),
);
const optionalText = z.preprocess((v) => (v === "" ? undefined : v), z.string().optional());
const jsonish = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => {
    if (typeof v !== "string") return v;
    if (v.trim() === "") return undefined;
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  }, schema);

const VariantsSchema = z
  .object({
    regional: z
      .object({
        mexican: z.string().optional(),
        caribbean: z.string().optional(),
        andean: z.string().optional(),
        central_american: z.string().optional(),
      })
      .partial()
      .optional(),
    en: z.array(z.string()).optional(),
    es: z.array(z.string()).optional(),
    expansion_en: z.string().optional(),
    expansion_es: z.string().optional(),
  })
  .strict();

export const TermImportSchema = z.object({
  english: z.string().trim().min(1),
  spanish: z.string().trim().min(1),
  definition: optionalText,
  example_en: optionalText,
  example_es: optionalText,
  body_system: optionalText,
  specialty: optionalText,
  level: z.coerce.number().int().min(1).max(5).default(2),
  is_false_cognate: bool.default(false),
  is_abbreviation: bool.default(false),
  variants: jsonish(VariantsSchema.optional()),
});

export const ScenarioLineSchema = z.object({
  speaker: z.string().min(1),
  language: z.enum(["en", "es"]),
  text: z.string().min(1),
  reference_translation: z.string().min(1),
  audio_path: z.string().nullable().optional(),
});

export const ScenarioImportSchema = z.object({
  title: z.string().trim().min(1),
  type: z.enum(["dialogue", "sight_translation", "ethics"]),
  level: z.coerce.number().int().min(1).max(5),
  setting: optionalText,
  regional_variant: optionalText,
  lines: jsonish(z.array(ScenarioLineSchema).min(1)),
});

export const ExamItemImportSchema = z
  .object({
    domain: z.enum(["medical_knowledge", "ethics", "roles_culture_legislation"]),
    question: z.string().trim().min(1),
    options: jsonish(z.array(z.string().min(1)).min(2).max(6)).optional(),
    option_a: optionalText,
    option_b: optionalText,
    option_c: optionalText,
    option_d: optionalText,
    answer_index: z.coerce.number().int().min(0),
    explanation: optionalText,
  })
  .transform((v) => ({
    domain: v.domain,
    question: v.question,
    options: v.options ?? [v.option_a, v.option_b, v.option_c, v.option_d].filter((o): o is string => !!o),
    answer_index: v.answer_index,
    explanation: v.explanation,
  }))
  .refine((v) => v.options.length >= 2 && v.answer_index < v.options.length, {
    message: "options must have at least 2 entries and answer_index must point to one of them",
  });

export type ImportKind = "terms" | "scenarios" | "exam_items";

const SCHEMAS = {
  terms: TermImportSchema,
  scenarios: ScenarioImportSchema,
  exam_items: ExamItemImportSchema,
} as const;

export type ParsedBatch<K extends ImportKind> = {
  items: z.infer<(typeof SCHEMAS)[K]>[];
  errors: { row: number; message: string }[];
};

export function parseBatch<K extends ImportKind>(kind: K, format: "csv" | "json", text: string): ParsedBatch<K> {
  let raw: unknown[];
  try {
    if (format === "json") {
      const data: unknown = JSON.parse(text);
      raw = Array.isArray(data) ? data : [data];
    } else {
      raw = parseCsv(text);
    }
  } catch (err) {
    return { items: [], errors: [{ row: 0, message: err instanceof Error ? err.message : "Could not parse" }] };
  }
  const schema = SCHEMAS[kind];
  const items: ParsedBatch<K>["items"] = [];
  const errors: ParsedBatch<K>["errors"] = [];
  raw.forEach((r, i) => {
    const res = schema.safeParse(r);
    if (res.success) items.push(res.data as ParsedBatch<K>["items"][number]);
    else errors.push({ row: i + 1, message: res.error.issues.map((x) => `${x.path.join(".") || "row"}: ${x.message}`).join("; ") });
  });
  return { items, errors };
}
