ALTER TABLE "attempts" ADD COLUMN "item_key" text;--> statement-breakpoint
ALTER TABLE "attempts" ADD COLUMN "source_text" text;--> statement-breakpoint
ALTER TABLE "attempts" ADD COLUMN "reference_text" text;--> statement-breakpoint
ALTER TABLE "attempts" ADD COLUMN "source_lang" text;--> statement-breakpoint
ALTER TABLE "attempts" ADD COLUMN "target_lang" text;--> statement-breakpoint
ALTER TABLE "attempts" ADD COLUMN "xp" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "note_pads" ADD COLUMN "drill_type" text;--> statement-breakpoint
ALTER TABLE "note_pads" ADD COLUMN "item_key" text;--> statement-breakpoint
ALTER TABLE "note_pads" ADD COLUMN "page_style" text DEFAULT 'blank' NOT NULL;--> statement-breakpoint
ALTER TABLE "note_pads" ADD COLUMN "duration_ms" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD COLUMN "time_zone" text DEFAULT 'UTC' NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "due" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "stability" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "difficulty" real DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "elapsed_days" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "scheduled_days" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "learning_steps" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "reps" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "lapses" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "state" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "symbols" ADD COLUMN "last_review" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "note_pads_user_idx" ON "note_pads" USING btree ("user_id","created_at");