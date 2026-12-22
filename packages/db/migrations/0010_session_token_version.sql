-- Migration 0010: session revocation via token version (logout / password reset).

ALTER TABLE "users" ADD COLUMN "token_version" integer NOT NULL DEFAULT 0;
ALTER TABLE "customers" ADD COLUMN "token_version" integer NOT NULL DEFAULT 0;
