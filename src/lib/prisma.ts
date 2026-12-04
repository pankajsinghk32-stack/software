import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

/**
 * Server-only Prisma Client singleton configured with the PostgreSQL driver adapter (`@prisma/adapter-pg`).
 * Do NOT import this module in any `"use client"` component.
 */

if (typeof window !== "undefined") {
  throw new Error("prisma.ts is server-only and must not be imported in client components.");
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  // Pool is created lazily; actual TCP connections are only opened when a query runs.
  const pool =
    globalForPrisma.pgPool ??
    new Pool({
      connectionString: connectionString || undefined,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.pgPool = pool;
  }

  const adapter = new PrismaPg(pool);

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
