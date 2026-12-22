/**
 * InterPuente database schema (Drizzle ORM, Supabase Postgres).
 *
 * Row-level security is enabled on every table. The policies themselves live in
 * the hand-written migration `supabase/migrations/*_rls_policies.sql` so they are
 * easy to review in one place.
 */
import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";

// ---------- Enums ----------

export const userRole = pgEnum("user_role", ["admin", "learner"]);
export const uiLanguage = pgEnum("ui_language", ["en", "es"]);
export const contentStatus = pgEnum("content_status", [
  "draft",
  "published",
  "rejected",
]);
export const cardDirection = pgEnum("card_direction", [
  "en_es",
  "es_en",
  "audio",
  "abbr",
]);
export const scenarioType = pgEnum("scenario_type", [
  "dialogue",
  "sight_translation",
  "ethics",
]);
export const notePadMode = pgEnum("note_pad_mode", ["practice", "exam"]);
export const examDomain = pgEnum("exam_domain", [
  "medical_knowledge",
  "ethics",
  "roles_culture_legislation",
]);
export const examType = pgEnum("exam_type", ["written", "oral"]);
export const feedbackKind = pgEnum("feedback_kind", ["bug", "idea", "content", "other"]);

// ---------- JSON shapes ----------

export type TermVariants = {
  /** Regional Spanish variants, e.g. { mexican: "...", caribbean: "..." } */
  regional?: Partial<
    Record<"mexican" | "caribbean" | "andean" | "central_american", string>
  >;
  /** Other accepted synonyms in either language. */
  en?: string[];
  es?: string[];
  /** For abbreviations: the full term, e.g. BP -> "blood pressure". */
  expansion_en?: string;
  expansion_es?: string;
};

export type ScenarioLine = {
  speaker: string;
  language: "en" | "es";
  text: string;
  reference_translation: string;
  audio_path?: string | null;
};

export type DrillError = {
  type: "omission" | "addition" | "substitution" | "register";
  source_span: string;
  learner_span: string;
  note: string;
  /** Notes checks (photo review, pad review): what kind of item was missed. */
  category?: "number" | "negation" | "link";
};

/**
 * One point of a handwritten stroke. x and y are in page units (a page is
 * 1000 units wide and 1414 tall), p is pen pressure 0–1, and t is milliseconds
 * relative to the start of the drill audio (or of the pad, when there is none).
 */
export type StrokePoint = { x: number; y: number; p: number; t: number };
export type Stroke = {
  id: string;
  tool: "pen" | "highlighter" | "eraser";
  page: number;
  /** Base line width in page units. */
  width?: number;
  points: StrokePoint[];
  /** Set when the stroke was erased, at this time (ms, same clock as points). */
  erasedAt?: number;
};

/** One graded unit of an oral mock: a mini-scenario (all its lines) or a sight translation. */
export type OralUnit = {
  kind: "consecutive" | "sight";
  scenarioId: string;
  title: string;
  /** Practice item keys, in order: scenario:<id>:<line> or scenario:<id>:all. */
  items: string[];
};

/** What a mock exam drew, and (once finished) how each part went. */
export type ExamDetails =
  | {
      kind: "written";
      itemIds: string[];
      answers?: Record<string, number | null>;
      addedTermIds?: string[];
    }
  | {
      kind: "oral";
      units: OralUnit[];
      attemptIds?: string[];
      /** Score 0–100 per unit, same order as units. */
      unitScores?: number[];
    };

export type DomainResult = { correct: number; total: number; score?: number };

export type LiveLine = {
  /** Audio chunk the line came from (order within the session). */
  seq?: number;
  at: string;
  language: "en" | "es";
  text: string;
  translation: string;
  difficult?: boolean;
};

// ---------- Tables ----------

export const profiles = pgTable("profiles", {
  id: uuid("id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  name: text("name"),
  role: userRole("role").notNull().default("learner"),
  currentLevel: smallint("current_level").notNull().default(1),
  uiLanguage: uiLanguage("ui_language").notNull().default("en"),
  /** IANA time zone from the learner's browser; used for daily streaks. */
  timeZone: text("time_zone").notNull().default("UTC"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}).enableRLS();

export const terms = pgTable(
  "terms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    english: text("english").notNull(),
    spanish: text("spanish").notNull(),
    variants: jsonb("variants").$type<TermVariants>().notNull().default({}),
    definition: text("definition"),
    exampleEn: text("example_en"),
    exampleEs: text("example_es"),
    bodySystem: text("body_system"),
    specialty: text("specialty"),
    /** Learning-path level the term belongs to (1–5). */
    level: smallint("level").notNull().default(2),
    isFalseCognate: boolean("is_false_cognate").notNull().default(false),
    isAbbreviation: boolean("is_abbreviation").notNull().default(false),
    status: contentStatus("status").notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("terms_status_idx").on(t.status),
    uniqueIndex("terms_english_spanish_uq").on(t.english, t.spanish),
  ],
).enableRLS();

export const decks = pgTable(
  "decks",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    level: smallint("level"),
    /** null = shared deck (admin-managed). */
    ownerId: uuid("owner_id").references(() => profiles.id, {
      onDelete: "cascade",
    }),
    /** The one personal deck each user gets. */
    isPersonal: boolean("is_personal").notNull().default(false),
    /** Grouping hint for shared decks: body_system | specialty | level. */
    kind: text("kind"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("decks_owner_idx").on(t.ownerId),
    uniqueIndex("decks_one_personal_per_user")
      .on(t.ownerId)
      .where(sql`${t.isPersonal}`),
  ],
).enableRLS();

export const deckTerms = pgTable(
  "deck_terms",
  {
    deckId: uuid("deck_id")
      .notNull()
      .references(() => decks.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.deckId, t.termId] }), index("deck_terms_term_idx").on(t.termId)],
).enableRLS();

export const cardStates = pgTable(
  "card_states",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    direction: cardDirection("direction").notNull(),
    due: timestamp("due", { withTimezone: true }).notNull(),
    stability: real("stability").notNull().default(0),
    difficulty: real("difficulty").notNull().default(0),
    elapsedDays: integer("elapsed_days").notNull().default(0),
    scheduledDays: integer("scheduled_days").notNull().default(0),
    learningSteps: integer("learning_steps").notNull().default(0),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    /** ts-fsrs State: 0 New, 1 Learning, 2 Review, 3 Relearning */
    state: smallint("state").notNull().default(0),
    lastReview: timestamp("last_review", { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.termId, t.direction] }),
    index("card_states_user_due_idx").on(t.userId, t.due),
  ],
).enableRLS();

export const cardReviews = pgTable(
  "card_reviews",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    termId: uuid("term_id")
      .notNull()
      .references(() => terms.id, { onDelete: "cascade" }),
    direction: cardDirection("direction").notNull(),
    /** ts-fsrs Rating: 1 Again, 2 Hard, 3 Good, 4 Easy */
    rating: smallint("rating").notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("card_reviews_user_idx").on(t.userId, t.reviewedAt)],
).enableRLS();

export const scenarios = pgTable("scenarios", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  type: scenarioType("type").notNull(),
  level: smallint("level").notNull(),
  setting: text("setting"),
  regionalVariant: text("regional_variant"),
  lines: jsonb("lines").$type<ScenarioLine[]>().notNull().default([]),
  status: contentStatus("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}).enableRLS();

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    scenarioId: uuid("scenario_id").references(() => scenarios.id, {
      onDelete: "set null",
    }),
    drillType: text("drill_type").notNull(),
    /** What was practised, e.g. "scenario:<id>:<line>" or "content:<set>:<item>". */
    itemKey: text("item_key"),
    /** Source and reference as they were at the time (content can change later). */
    sourceText: text("source_text"),
    referenceText: text("reference_text"),
    sourceLang: text("source_lang"),
    targetLang: text("target_lang"),
    recordingPath: text("recording_path"),
    transcript: text("transcript"),
    errors: jsonb("errors").$type<DrillError[]>().notNull().default([]),
    score: real("score"),
    xp: integer("xp").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("attempts_user_idx").on(t.userId, t.createdAt)],
).enableRLS();

export const notePads = pgTable(
  "note_pads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    attemptId: uuid("attempt_id").references(() => attempts.id, {
      onDelete: "set null",
    }),
    mode: notePadMode("mode").notNull().default("practice"),
    /** Drill the pad was used with (null for free practice). */
    drillType: text("drill_type"),
    /** Audio the strokes are synced to, e.g. "scenario:<id>:<line>". */
    itemKey: text("item_key"),
    pageStyle: text("page_style").notNull().default("blank"),
    strokes: jsonb("strokes").$type<Stroke[]>().notNull().default([]),
    pageCount: smallint("page_count").notNull().default(1),
    durationMs: integer("duration_ms").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("note_pads_user_idx").on(t.userId, t.createdAt)],
).enableRLS();

export const symbols = pgTable(
  "symbols",
  {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  meaning: text("meaning").notNull(),
  imagePath: text("image_path"),
  strokes: jsonb("strokes").$type<Stroke[]>(),
  example: text("example"),
  // FSRS state for the symbol drill (same meaning as in card_states).
  due: timestamp("due", { withTimezone: true }).notNull().defaultNow(),
  stability: real("stability").notNull().default(0),
  difficulty: real("difficulty").notNull().default(0),
  elapsedDays: integer("elapsed_days").notNull().default(0),
  scheduledDays: integer("scheduled_days").notNull().default(0),
  learningSteps: integer("learning_steps").notNull().default(0),
  reps: integer("reps").notNull().default(0),
  lapses: integer("lapses").notNull().default(0),
  state: smallint("state").notNull().default(0),
  lastReview: timestamp("last_review", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  },
  (t) => [index("symbols_user_due_idx").on(t.userId, t.due)],
).enableRLS();

export const examItems = pgTable("exam_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  domain: examDomain("domain").notNull(),
  question: text("question").notNull(),
  options: jsonb("options").$type<string[]>().notNull(),
  answerIndex: smallint("answer_index").notNull(),
  explanation: text("explanation"),
  status: contentStatus("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}).enableRLS();

export const examAttempts = pgTable("exam_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  type: examType("type").notNull(),
  /** full = the real exam format; short = a quick practice run (not counted for readiness). */
  variant: text("variant").notNull().default("full"),
  score: real("score"),
  resultsByDomain: jsonb("results_by_domain")
    .$type<Record<string, DomainResult>>()
    .notNull()
    .default({}),
  passed: boolean("passed"),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  details: jsonb("details").$type<ExamDetails | null>(),
},
(t) => [index("exam_attempts_user_idx").on(t.userId, t.startedAt)],
).enableRLS();

/** NBCMI registration checklist: one row per item the learner has ticked. */
export const examChecklist = pgTable(
  "exam_checklist",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    item: text("item").notNull(),
    checkedAt: timestamp("checked_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.item] })],
).enableRLS();

export const liveSessions = pgTable(
  "live_sessions",
  {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  lines: jsonb("lines").$type<LiveLine[]>().notNull().default([]),
  savedTermIds: jsonb("saved_term_ids").$type<string[]>().notNull().default([]),
  },
  (t) => [index("live_sessions_user_idx").on(t.userId, t.startedAt)],
).enableRLS();

export const levelProgress = pgTable(
  "level_progress",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    level: smallint("level").notNull(),
    checkpointScore: real("checkpoint_score"),
    unlockedAt: timestamp("unlocked_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.level] })],
).enableRLS();

export const aiUsage = pgTable(
  "ai_usage",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    job: text("job").notNull(),
    costUsd: numeric("cost_usd", { precision: 10, scale: 6, mode: "number" })
      .notNull()
      .default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("ai_usage_user_idx").on(t.userId, t.createdAt),
    check("ai_usage_cost_nonnegative", sql`${t.costUsd} >= 0`),
  ],
).enableRLS();

/** In-app feedback from colleagues during the beta. */
export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    kind: feedbackKind("kind").notNull().default("other"),
    message: text("message").notNull(),
    /** Path of the screen the feedback was sent from. */
    page: text("page"),
    userAgent: text("user_agent"),
    resolved: boolean("resolved").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("feedback_created_idx").on(t.createdAt),
    check("feedback_message_length", sql`char_length(${t.message}) between 1 and 4000`),
  ],
).enableRLS();

export type Term = typeof terms.$inferSelect;
export type NewTerm = typeof terms.$inferInsert;
export type Deck = typeof decks.$inferSelect;
export type Scenario = typeof scenarios.$inferSelect;
export type ExamItem = typeof examItems.$inferSelect;
export type Profile = typeof profiles.$inferSelect;
export type Attempt = typeof attempts.$inferSelect;
export type NotePad = typeof notePads.$inferSelect;
export type SymbolRow = typeof symbols.$inferSelect;
export type ExamAttempt = typeof examAttempts.$inferSelect;
export type Feedback = typeof feedback.$inferSelect;
