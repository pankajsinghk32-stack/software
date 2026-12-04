import { NextResponse } from "next/server";
import { createUser, listUsers } from "@/services/user.service";
import { registerSchema } from "@/lib/validations/auth.schema";
import { validateRequestJson } from "@/lib/utils";
import type { ApiResponse, UserSummary } from "@/types";

export const runtime = "nodejs";

/**
 * GET /api/users
 * Placeholder endpoint that delegates to `user.service.ts`.
 * TODO: Enforce ADMIN role via Auth.js and query user accounts from PostgreSQL.
 */
export async function GET(): Promise<NextResponse<ApiResponse<UserSummary[]>>> {
  try {
    const result = await listUsers();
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
        message: "Failed to retrieve users.",
      },
      { status: 500 },
    );
  }
}

/**
 * POST /api/users
 * Validates user creation payloads with Zod before delegating to the service layer.
 * TODO: Enforce authorization, hash password with `bcryptjs`, and save user in PostgreSQL.
 */
export async function POST(request: Request): Promise<NextResponse<ApiResponse<null>>> {
  try {
    const validation = await validateRequestJson(request, registerSchema);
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

    const { fullName, email, password, role } = validation.data;
    const result = await createUser({ fullName, email, password, role });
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
        message: "Failed to process user request.",
      },
      { status: 500 },
    );
  }
}
