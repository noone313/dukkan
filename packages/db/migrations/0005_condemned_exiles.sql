ALTER TABLE "store_settings" ADD COLUMN IF NOT EXISTS "theme_options" jsonb DEFAULT '{}'::jsonb NOT NULL;
