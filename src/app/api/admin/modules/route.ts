import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/admin-auth";
import { validateRequestJson } from "@/lib/utils";
import { adminCreateModuleSchema } from "@/lib/validations/assignment.schema";
import {
  createModuleAsAdmin,
  listAllModulesForAdmin,
} from "@/services/module.service";
import type { AdminModuleSummary, ApiResponse } from "@/types";

export const runtime = "nodejs";

export async function GET(): Promise<
  NextResponse<ApiResponse<AdminModuleSummary[] | null>>
> {
  try {
    const authCheck = await requireAdminSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const modules = await listAllModulesForAdmin();
    return NextResponse.json(
      {
        success: true,
        message: "Modules retrieved successfully.",
        data: modules,
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Failed to list modules for admin:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load modules.", data: null },
      { status: 500 },
    );
  }
}

export async function POST(
  request: Request,
): Promise<NextResponse<ApiResponse<AdminModuleSummary | null>>> {
  try {
    const authCheck = await requireAdminSession();
    if (!authCheck.ok) {
      return authCheck.error;
    }

    const contentType = request.headers.get("content-type") ?? "";
    let rawInput: unknown;
    let materialFile: File | null = null;

    if (contentType.includes("multipart/form-data")) {
      let formData: FormData;
      try {
        formData = await request.formData();
      } catch {
        return NextResponse.json(
          { success: false, message: "Invalid multipart form data.", data: null },
          { status: 400 },
        );
      }

      const fileField = formData.get("file");
      if (fileField instanceof File && fileField.name && fileField.size > 0) {
        materialFile = fileField;
      } else if (fileField instanceof File && fileField.name && fileField.size === 0) {
        return NextResponse.json(
          {
            success: false,
            message: "The selected file is empty.",
            errors: { file: ["The selected file is empty."] },
            data: null,
          },
          { status: 400 },
        );
      }

      rawInput = {
        code: formData.get("code"),
        title: formData.get("title"),
        description: formData.get("description") || undefined,
        semester: formData.get("semester"),
        lecturerId: formData.get("lecturerId"),
      };

      const parsed = adminCreateModuleSchema.safeParse(rawInput);
      if (!parsed.success) {
        const errors: Record<string, string[]> = {};
        for (const issue of parsed.error.issues) {
          const field = issue.path.length > 0 ? issue.path.join(".") : "_root";
          errors[field] = [...(errors[field] ?? []), issue.message];
        }
        return NextResponse.json(
          {
            success: false,
            message: "Validation failed.",
            errors,
            data: null,
          },
          { status: 400 },
        );
      }

      const result = await createModuleAsAdmin(parsed.data, materialFile);
      return NextResponse.json(
        {
          success: result.success,
          message: result.message,
          data: result.data ?? null,
          errors: result.errors,
        },
        { status: result.status },
      );
    }

    const validation = await validateRequestJson(request, adminCreateModuleSchema);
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

    const result = await createModuleAsAdmin(validation.data);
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
    console.error("Failed to create module as admin:", error);
    return NextResponse.json(
      { success: false, message: "Failed to create module.", data: null },
      { status: 500 },
    );
  }
}
