-- Migration 0011: store text overrides for merchant-editable storefront strings.
-- كل Merchant يمكنه تعديل نصوص واجهة متجره (عربي/إنجليزي) دون كود.
-- يتم عزل النصوص لكل متجر عبر store_id مع فهرس فريد على (store_id, locale, key).

CREATE TABLE "store_text_overrides" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
    "locale" text NOT NULL CHECK ("locale" IN ('ar', 'en')),
    "key" text NOT NULL,
    "value" text NOT NULL,
    "updated_by" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX "store_text_overrides_store_idx" ON "store_text_overrides" ("store_id");
CREATE UNIQUE INDEX "store_text_overrides_store_locale_key_uq" ON "store_text_overrides" ("store_id", "locale", "key");
