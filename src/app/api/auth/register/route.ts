import { NextResponse } from "next/server";
import { validateRequestJson } from "@/lib/utils";
import { registerSchema } from "@/lib/validations/auth.schema";
import { registerPublicUser } from "@/services/user.service";
import type { ApiResponse, UserSummary } from "@/types";

export const runtime = "nodejs";

/**
 * POST /api/auth/register
 * Public registration endpoint for Student (and Lecturer) accounts.
 */
export async function POST(
  request: Request,
): Promise<NextResponse<ApiResponse<UserSummary | null>>> {
  try {
    const validation = await validateRequestJson(request, registerSchema);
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

    const { fullName, email, password, role } = validation.data;
    const result = await registerPublicUser({ fullName, email, password, role });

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
    console.error("Registration error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Unable to complete registration right now. Please try again.",
        data: null,
      },
      { status: 500 },
    );
  }
}
