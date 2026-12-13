CREATE TABLE "email_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"to" text NOT NULL,
	"subject" text NOT NULL,
	"html" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'logged' NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "store_settings" ALTER COLUMN "theme" SET DEFAULT 'atelier';--> statement-breakpoint
ALTER TABLE "store_settings" ALTER COLUMN "primary_color" SET DEFAULT '#2f4f43';--> statement-breakpoint
ALTER TABLE "store_settings" ALTER COLUMN "font_ar" SET DEFAULT 'notoNaskh';--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "accent_color" text;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "radius_style" text DEFAULT 'soft' NOT NULL;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "motion_level" text DEFAULT 'full' NOT NULL;--> statement-breakpoint
ALTER TABLE "store_settings" ADD COLUMN "hidden_sections" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
CREATE INDEX "email_log_created_idx" ON "email_log" USING btree ("created_at");