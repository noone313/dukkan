-- Migration 0008: COD settlement files, matched lines, and order markers.

CREATE TYPE "cod_settlement_status" AS ENUM ('draft', 'confirmed');
CREATE TYPE "cod_reference_type" AS ENUM ('order_number', 'tracking_code', 'phone');
CREATE TYPE "cod_file_status" AS ENUM ('uploaded', 'reviewed');
CREATE TYPE "cod_match_status" AS ENUM (
  'matched',
  'amount_mismatch',
  'not_found',
  'duplicate',
  'already_settled'
);

CREATE TABLE "cod_settlements" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "courier_name" text NOT NULL,
  "file_name" text NOT NULL,
  "file_hash" text NOT NULL,
  "status" "cod_settlement_status" NOT NULL DEFAULT 'draft',
  "totals" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_by" text NOT NULL,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "confirmed_at" timestamp with time zone
);

CREATE TABLE "cod_settlement_lines" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "settlement_id" uuid NOT NULL REFERENCES "cod_settlements"("id") ON DELETE CASCADE,
  "store_id" uuid NOT NULL REFERENCES "stores"("id") ON DELETE CASCADE,
  "row_number" integer NOT NULL,
  "reference" text NOT NULL,
  "reference_type" "cod_reference_type" NOT NULL,
  "collected_amount" numeric(12, 2) NOT NULL DEFAULT '0',
  "file_status" "cod_file_status" NOT NULL DEFAULT 'uploaded',
  "delivery_fee" numeric(12, 2),
  "match_status" "cod_match_status" NOT NULL,
  "order_id" uuid REFERENCES "orders"("id") ON DELETE SET NULL,
  "expected_amount" numeric(12, 2),
  "note" text
);

CREATE UNIQUE INDEX "cod_settlements_store_file_hash_uq"
  ON "cod_settlements" ("store_id", "file_hash")
  WHERE "status" = 'confirmed';

CREATE INDEX "cod_settlements_store_idx"
  ON "cod_settlements" ("store_id");

CREATE INDEX "cod_settlements_store_status_created_idx"
  ON "cod_settlements" ("store_id", "status", "created_at");

CREATE INDEX "cod_settlement_lines_settlement_idx"
  ON "cod_settlement_lines" ("settlement_id");

CREATE INDEX "cod_settlement_lines_store_idx"
  ON "cod_settlement_lines" ("store_id");

CREATE INDEX "cod_settlement_lines_order_idx"
  ON "cod_settlement_lines" ("order_id");

CREATE UNIQUE INDEX "cod_settlement_lines_settlement_row_uq"
  ON "cod_settlement_lines" ("settlement_id", "row_number");

ALTER TABLE "orders"
  ADD COLUMN "cod_settled_at" timestamp with time zone,
  ADD COLUMN "cod_settlement_id" uuid REFERENCES "cod_settlements"("id") ON DELETE SET NULL;

CREATE INDEX "orders_store_cod_settled_idx"
  ON "orders" ("store_id", "status", "cod_settled_at");