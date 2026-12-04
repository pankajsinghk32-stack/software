import { NextResponse } from "next/server";
import { createSubmission, listSubmissions } from "@/services/submission.service";
import { createSubmissionSchema } from "@/lib/validations/assignment.schema";
import { validateRequestJson } from "@/lib/utils";
import type { ApiResponse, SubmissionSummary } from "@/types";

export const runtime = "nodejs";

/**
 * GET /api/submissions
 * Placeholder endpoint that delegates to `submission.service.ts`.
 * TODO: Authenticate request via Auth.js and query student/lecturer submissions from PostgreSQL.
 */
export async function GET(): Promise<NextResponse<ApiResponse<SubmissionSummary[]>>> {
  try {
    const result = await listSubmissions();
    return NextResponse.json(
      {
        success: true,
        message: result.message,
        data: result.data ?? [],
      },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to retrieve submissions.",
      },
      { status: 500 },
    );
  }
}

/**
 * POST /api/submissions
 * Validates submission metadata payloads with Zod before delegating to the service layer.
 * TODO: Enforce STUDENT role, handle file storage, and persist submissions in PostgreSQL via Prisma.
 */
export async function POST(request: Request): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const validation = await validateRequestJson(request, createSubmissionSchema);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: validation.message,
          errors: validation.errors,
        },
        { status: 400 },
      );
    }

    const result = await createSubmission(validation.data);
    return NextResponse.json(
      {
        success: result.implemented,
        message: result.message,
        data: null,
      },
      { status: 501 },
    );
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to process submission request.",
      },
      { status: 500 },
    );
  }
}
