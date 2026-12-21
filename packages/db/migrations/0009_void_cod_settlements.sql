-- Migration 0009: allow voiding a confirmed COD settlement.

ALTER TYPE "cod_settlement_status" ADD VALUE IF NOT EXISTS 'voided';

ALTER TABLE "cod_settlements"
  ADD COLUMN "voided_at" timestamp with time zone,
  ADD COLUMN "voided_by" text,
  ADD COLUMN "void_reason" text;
