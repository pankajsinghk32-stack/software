import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createUser, listUsers } from "@/services/user.service";
import { adminCreateUserSchema } from "@/lib/validations/auth.schema";
import { validateRequestJson } from "@/lib/utils";
import type { ApiResponse, UserSummary } from "@/types";

export const runtime = "nodejs";

/**
 * GET /api/users
 * Returns all user accounts (excluding password hashes) for ADMIN users.
 */
export async function GET(): Promise<NextResponse<ApiResponse<UserSummary[]>>> {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
        },
        { status: 401 },
      );
    }

    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: administrator access is required.",
        },
        { status: 403 },
      );
    }

    const result = await listUsers();
    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data ?? [],
      },
      { status: result.status },
    );
  } catch (error) {
    console.error("Failed to retrieve users:", error);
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
 * Administrator-only endpoint for provisioning Student, Lecturer, or Admin accounts.
 */
export async function POST(
  request: Request,
): Promise<NextResponse<ApiResponse<UserSummary | null>>> {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        {
          success: false,
          message: "Authentication required.",
          data: null,
        },
        { status: 401 },
      );
    }

    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        {
          success: false,
          message: "Forbidden: administrator access is required.",
          data: null,
        },
        { status: 403 },
      );
    }

    const validation = await validateRequestJson(request, adminCreateUserSchema);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: validation.message,
          errors: validation.errors,
          data: null,
        },
        { status: 400 },
      );
    }

    const result = await createUser(validation.data);
    return NextResponse.json(
      {
        success: result.success,
        message: result.message,
        data: result.data ?? null,
        errors: result.errors,
      },
      { status: result.status },
    );
  } catch (error) {
    console.error("Failed to create user:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to process user request.",
        data: null,
      },
      { status: 500 },
    );
  }
}
