import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Role } from "@prisma/client";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

interface SeedAccount {
  fullName: string;
  email: string;
  password: string;
  role: Role;
}

const seedAccounts: SeedAccount[] = [
  {
    fullName: "System Administrator",
    email: "admin@university.edu",
    password: "Admin@1234",
    role: Role.ADMIN,
  },
];

async function main() {
  for (const account of seedAccounts) {
    const passwordHash = await bcrypt.hash(account.password, 12);
    await prisma.user.upsert({
      where: { email: account.email },
      update: {},
      create: {
        fullName: account.fullName,
        name: account.fullName,
        email: account.email,
        passwordHash,
        role: account.role,
      },
    });
  }

  console.log("Seeded default ADMIN account.");
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
