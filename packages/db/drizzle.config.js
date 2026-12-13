"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const drizzle_kit_1 = require("drizzle-kit");
const dotenv_1 = require("dotenv");
(0, dotenv_1.config)({ path: '../../.env' });
exports.default = (0, drizzle_kit_1.defineConfig)({
    schema: './src/schema.ts',
    out: './migrations',
    dialect: 'postgresql',
    dbCredentials: {
        url: process.env.DATABASE_URL ?? 'postgres://dukkan:dukkan@localhost:5433/dukkan',
    },
    verbose: true,
    strict: false,
});
