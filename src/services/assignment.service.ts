import type { AssignmentSummary } from "@/types";
import type { CreateAssignmentInput } from "@/lib/validations/assignment.schema";

/**
 * Server-side business logic for academic assignments.
 *
 * Architecture note:
 * Next.js Route Handlers in `src/app/api/assignments/route.ts` validate incoming HTTP
 * requests and delegate business logic and Prisma queries to this service layer.
 * Keeping business rules here allows multiple developers to test and maintain
 * domain logic independently of HTTP request/response handling.
 */

export interface ServicePlaceholderResult<T> {
  implemented: boolean;
  message: string;
  data?: T;
}

export async function listAssignments(): Promise<ServicePlaceholderResult<AssignmentSummary[]>> {
  // TODO: Query PostgreSQL via `@/lib/prisma` (e.g., `prisma.assignment.findMany(...)`)
  // once database models and migrations are created.
  return {
    implemented: false,
    message: "Assignments endpoint placeholder: database connection is not configured yet.",
    data: [],
  };
}

export async function createAssignment(
  input: CreateAssignmentInput,
): Promise<ServicePlaceholderResult<null>> {
  // TODO: Verify lecturer session via Auth.js and persist `input` with Prisma.
  void input;
  return {
    implemented: false,
    message: "Assignment creation is not implemented yet; no data was saved.",
    data: null,
  };
}
