CREATE TABLE "exam_checklist" (
	"user_id" uuid NOT NULL,
	"item" text NOT NULL,
	"checked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exam_checklist_user_id_item_pk" PRIMARY KEY("user_id","item")
);
--> statement-breakpoint
ALTER TABLE "exam_checklist" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "variant" text DEFAULT 'full' NOT NULL;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "details" jsonb;--> statement-breakpoint
ALTER TABLE "exam_checklist" ADD CONSTRAINT "exam_checklist_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exam_attempts_user_idx" ON "exam_attempts" USING btree ("user_id","started_at");