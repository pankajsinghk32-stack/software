import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { NextAuthConfig } from "next-auth";

/**
 * Server-side Auth.js (next-auth v5) preparation.
 *
 * TODO (Authentication implementation step):
 * 1. Define User / Account / Session models in `prisma/schema.prisma`.
 * 2. Connect `@auth/prisma-adapter` with `prisma` from `@/lib/prisma`.
 * 3. Implement real credential verification using `bcryptjs` and `loginSchema`.
 * 4. Expose `/api/auth/[...nextauth]/route.ts` once authentication is enabled.
 */
export const authConfig: NextAuthConfig = {
  // adapter: PrismaAdapter(prisma), // Enable once Prisma database models exist
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "University Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize() {
        // Placeholder: real authentication is intentionally not implemented yet.
        return null;
      },
    }),
  ],
  secret: process.env.AUTH_SECRET,
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
