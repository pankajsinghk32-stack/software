import type { FeedbackSummary, SubmissionSummary } from "@/types";
import type {
  CreateFeedbackInput,
  CreateSubmissionInput,
} from "@/lib/validations/assignment.schema";
import type { ServicePlaceholderResult } from "@/services/assignment.service";

/**
 * Server-side business logic for student submissions and lecturer feedback.
 *
 * Architecture note:
 * Route Handlers (`src/app/api/submissions/route.ts` and `src/app/api/feedback/route.ts`)
 * call these service functions after validating payloads with Zod.
 */

export async function listSubmissions(): Promise<ServicePlaceholderResult<SubmissionSummary[]>> {
  // TODO: Query PostgreSQL via `@/lib/prisma` filtered by authenticated student or lecturer course.
  return {
    implemented: false,
    message: "Submissions endpoint placeholder: database connection is not configured yet.",
    data: [],
  };
}

export async function createSubmission(
  input: CreateSubmissionInput,
): Promise<ServicePlaceholderResult<null>> {
  // TODO: Verify student session, enforce assignment deadline, store file metadata, and save via Prisma.
  void input;
  return {
    implemented: false,
    message: "Submission upload is not implemented yet; no file or record was saved.",
    data: null,
  };
}

export async function listFeedback(): Promise<ServicePlaceholderResult<FeedbackSummary[]>> {
  // TODO: Query lecturer feedback records via `@/lib/prisma`.
  return {
    implemented: false,
    message: "Feedback endpoint placeholder: database connection is not configured yet.",
    data: [],
  };
}

export async function createFeedback(
  input: CreateFeedbackInput,
): Promise<ServicePlaceholderResult<null>> {
  // TODO: Verify lecturer session and store grade/feedback in PostgreSQL via Prisma.
  void input;
  return {
    implemented: false,
    message: "Feedback creation is not implemented yet; no feedback was saved.",
    data: null,
  };
}
