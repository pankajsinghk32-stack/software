import { NextResponse } from "next/server";
import { createAssignment, listAssignments } from "@/services/assignment.service";
import { createAssignmentSchema } from "@/lib/validations/assignment.schema";
import { validateRequestJson } from "@/lib/utils";
import type { ApiResponse, AssignmentSummary } from "@/types";

export const runtime = "nodejs";

/**
 * GET /api/assignments
 * Placeholder endpoint that delegates to `assignment.service.ts`.
 * TODO: Authenticate request via Auth.js and return assignments from PostgreSQL.
 */
export async function GET(): Promise<NextResponse<ApiResponse<AssignmentSummary[]>>> {
  try {
    const result = await listAssignments();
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
        message: "Failed to retrieve assignments.",
      },
      { status: 500 },
    );
  }
}

/**
 * POST /api/assignments
 * Validates assignment payloads with Zod before delegating to the service layer.
 * TODO: Enforce LECTURER role and persist new assignments in PostgreSQL via Prisma.
 */
export async function POST(request: Request): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const validation = await validateRequestJson(request, createAssignmentSchema);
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

    const result = await createAssignment(validation.data);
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
        message: "Failed to process assignment request.",
      },
      { status: 500 },
    );
  }
}
