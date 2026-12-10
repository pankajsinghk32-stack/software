import type { NextAuthConfig } from "next-auth";
import type { UserRole } from "@/types";

/**
 * Lightweight, Edge/Proxy-safe Auth.js configuration (no Prisma or Node-only imports).
 * Full credential verification and PrismaAdapter are attached in `src/lib/auth.ts`.
 */
export const authConfig: NextAuthConfig = {
  secret: process.env.AUTH_SECRET,
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.fullName = user.fullName;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
        session.user.fullName = token.fullName as string;
        session.user.name = token.fullName as string;
      }
      return session;
    },
  },
};
