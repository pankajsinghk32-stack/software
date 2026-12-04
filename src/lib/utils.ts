import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ZodType } from "zod";

/**
 * Merges Tailwind CSS class names conditionally without conflicting utility overrides.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Safely parses a JSON HTTP request body and validates it against a Zod schema.
 */
export async function validateRequestJson<T>(
  request: Request,
  schema: ZodType<T>,
): Promise<
  | { success: true; data: T }
  | { success: false; message: string; errors?: Record<string, string[]> }
> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return {
      success: false,
      message: "Invalid JSON payload.",
    };
  }

  const parsed = schema.safeParse(rawBody);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path.length > 0 ? issue.path.join(".") : "_root";
      errors[field] = [...(errors[field] ?? []), issue.message];
    }
    return {
      success: false,
      message: "Validation failed.",
      errors,
    };
  }

  return {
    success: true,
    data: parsed.data,
  };
}
