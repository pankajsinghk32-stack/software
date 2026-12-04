import type { UserSummary } from "@/types";
import type { RegisterInput } from "@/lib/validations/auth.schema";
import type { ServicePlaceholderResult } from "@/services/assignment.service";

/**
 * Server-side business logic for user account management.
 *
 * Architecture note:
 * `src/app/api/users/route.ts` calls these functions for administrator account
 * management and user registration workflows. Password hashing (`bcryptjs`) and
 * Prisma queries will live exclusively in this server-side service layer.
 */

export async function listUsers(): Promise<ServicePlaceholderResult<UserSummary[]>> {
  // TODO: Verify ADMIN role via Auth.js session and query users via `@/lib/prisma` (excluding password hashes).
  return {
    implemented: false,
    message: "Users endpoint placeholder: database connection is not configured yet.",
    data: [],
  };
}

export async function createUser(
  input: Omit<RegisterInput, "confirmPassword">,
): Promise<ServicePlaceholderResult<null>> {
  // TODO: Verify ADMIN authorization (or registration policy), hash password with `bcryptjs`,
  // and create the user in PostgreSQL via `@/lib/prisma`.
  void input;
  return {
    implemented: false,
    message: "User creation is not implemented yet; no account was saved.",
    data: null,
  };
}
