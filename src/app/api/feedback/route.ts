import { NextResponse } from "next/server";
import { createFeedback, listFeedback } from "@/services/submission.service";
import { createFeedbackSchema } from "@/lib/validations/assignment.schema";
import { validateRequestJson } from "@/lib/utils";
import type { ApiResponse, FeedbackSummary } from "@/types";

export const runtime = "nodejs";

/**
 * GET /api/feedback
 * Placeholder endpoint that delegates to `submission.service.ts`.
 * TODO: Authenticate request via Auth.js and retrieve feedback from PostgreSQL.
 */
export async function GET(): Promise<NextResponse<ApiResponse<FeedbackSummary[]>>> {
  try {
    const result = await listFeedback();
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
        message: "Failed to retrieve feedback.",
      },
      { status: 500 },
    );
  }
}

/**
 * POST /api/feedback
 * Validates lecturer feedback payloads with Zod before delegating to the service layer.
 * TODO: Enforce LECTURER role and save feedback/grades in PostgreSQL via Prisma.
 */
export async function POST(request: Request): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const validation = await validateRequestJson(request, createFeedbackSchema);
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

    const result = await createFeedback(validation.data);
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
        message: "Failed to process feedback request.",
      },
      { status: 500 },
    );
  }
}
