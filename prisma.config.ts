import "dotenv/config";
import { defineConfig } from "prisma/config";

// Prisma 7 configuration for PostgreSQL (local database: student_assignment_db)
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Fallback to empty string so `prisma generate` works before .env is configured
    url: process.env.DATABASE_URL ?? "",
  },
});
