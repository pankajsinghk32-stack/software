import type { DefaultSession } from "next-auth";
import type { UserRole } from "@/types";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      fullName: string;
      role: UserRole;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    fullName: string;
    role: UserRole;
  }
}

declare module "@auth/core/jwt" {
  interface JWT {
    id: string;
    fullName: string;
    role: UserRole;
  }
}
