CREATE TYPE "abandoned_cart_status" AS ENUM ('open', 'recovered', 'ordered', 'dismissed');

CREATE TABLE "abandoned_carts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "store_id" uuid NOT NULL,
  "customer_phone" text NOT NULL,
  "customer_name" text,
  "items" jsonb NOT NULL,
  "subtotal" numeric(12, 2) NOT NULL,
  "currency" text NOT NULL,
  "recovery_token" text NOT NULL,
  "status" "abandoned_cart_status" NOT NULL DEFAULT 'open',
  "last_activity_at" timestamp with time zone NOT NULL DEFAULT now(),
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "contacted_at" timestamp with time zone,
  "order_id" uuid REFERENCES "orders"("id") ON DELETE SET NULL
);

CREATE UNIQUE INDEX "abandoned_carts_recovery_token_uq" ON "abandoned_carts" ("recovery_token");
CREATE UNIQUE INDEX "abandoned_carts_open_uq" ON "abandoned_carts" ("store_id", "customer_phone") WHERE "status" = 'open';
CREATE INDEX "abandoned_carts_store_status_activity_idx" ON "abandoned_carts" ("store_id", "status", "last_activity_at");