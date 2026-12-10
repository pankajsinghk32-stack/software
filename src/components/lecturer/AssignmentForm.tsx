"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import type {
  ApiResponse,
  LecturerAssignmentDetail,
  LecturerModuleSummary,
} from "@/types";

const assignmentFormSchema = z.object({
  moduleId: z.string().trim().min(1, "Please select an assigned module."),
  title: z
    .string()
    .trim()
    .min(3, "Assignment title must be at least 3 characters.")
    .max(150, "Assignment title cannot exceed 150 characters."),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters.")
    .max(5000, "Description cannot exceed 5000 characters."),
  dueDate: z
    .string()
    .trim()
    .min(1, "Deadline date and time is required.")
    .refine((val) => !Number.isNaN(new Date(val).getTime()), {
      message: "Please provide a valid deadline date and time.",
    }),
  maxScore: z.coerce
    .number({ message: "Maximum score must be a whole number." })
    .int("Maximum score must be a whole number.")
    .min(1, "Maximum score must be at least 1.")
    .max(1000, "Maximum score cannot exceed 1000."),
  publishNow: z.boolean(),
});

type AssignmentFormValues = z.infer<typeof assignmentFormSchema>;

function toDateTimeLocalValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const offsetMinutes = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offsetMinutes * 60_000);
  return local.toISOString().slice(0, 16);
}

export interface AssignmentFormProps {
  modules: LecturerModuleSummary[];
  mode: "create" | "edit";
  initialAssignment?: LecturerAssignmentDetail;
}

export function AssignmentForm({
  modules,
  mode,
  initialAssignment,
}: AssignmentFormProps) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AssignmentFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(assignmentFormSchema) as any,
    defaultValues: {
      moduleId: initialAssignment?.moduleId ?? modules[0]?.id ?? "",
      title: initialAssignment?.title ?? "",
      description: initialAssignment?.description ?? "",
      dueDate: toDateTimeLocalValue(initialAssignment?.dueDate),
      maxScore: initialAssignment?.maxScore ?? 100,
      publishNow: initialAssignment
        ? initialAssignment.publishStatus === "PUBLISHED"
        : false,
    },
  });

  const onSubmit = async (values: AssignmentFormValues) => {
    setFeedback(null);

    try {
      const dueDateIso = new Date(values.dueDate).toISOString();
      const endpoint =
        mode === "create"
          ? "/api/lecturer/assignments"
          : `/api/lecturer/assignments/${initialAssignment?.id}`;

      const bodyPayload =
        mode === "create"
          ? {
              moduleId: values.moduleId,
              title: values.title,
              description: values.description,
              dueDate: dueDateIso,
              maxScore: values.maxScore,
              publishNow: values.publishNow,
            }
          : {
              moduleId: values.moduleId,
              title: values.title,
              description: values.description,
              dueDate: dueDateIso,
              maxScore: values.maxScore,
              status: values.publishNow ? "PUBLISHED" : "DRAFT",
            };

      const response = await fetch(endpoint, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
      });

      const payload = (await response.json()) as ApiResponse<LecturerAssignmentDetail | null>;

      if (!response.ok || !payload.success || !payload.data) {
        if (payload.errors) {
          for (const [field, messages] of Object.entries(payload.errors)) {
            if (messages.length > 0) {
              setError(field as keyof AssignmentFormValues, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        setFeedback({
          type: "error",
          message: payload.message || "Unable to save assignment.",
        });
        return;
      }

      if (mode === "create") {
        router.push(`/lecturer/assignments/${payload.data.id}`);
        router.refresh();
        return;
      }

      setFeedback({
        type: "success",
        message: payload.message || "Assignment updated successfully.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "An unexpected error occurred while saving the assignment.",
      });
    }
  };

  if (modules.length === 0) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-semibold">No assigned modules found</p>
        <p className="mt-1 text-amber-800">
          You need at least one module in your workspace before creating an assignment.
        </p>
        <Link
          href="/lecturer/modules"
          className="mt-3 inline-flex items-center rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-800"
        >
          Go to My Modules
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="assignment-module"
            className="block text-sm font-medium text-slate-700"
          >
            Assigned Module
          </label>
          <select
            id="assignment-module"
            aria-invalid={Boolean(errors.moduleId)}
            className={cn(
              "block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900",
              "transition-colors focus:outline-none focus:ring-2",
              errors.moduleId
                ? "border-rose-500 focus:border-rose-500 focus:ring-rose-200"
                : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-100",
            )}
            {...register("moduleId")}
          >
            {modules.map((mod) => (
              <option key={mod.id} value={mod.id}>
                {mod.code} — {mod.title}
              </option>
            ))}
          </select>
          {errors.moduleId && (
            <p className="text-xs font-medium text-rose-600" role="alert">
              {errors.moduleId.message}
            </p>
          )}
        </div>

        <Input
          label="Maximum Marks"
          type="number"
          min={1}
          max={1000}
          error={errors.maxScore?.message}
          {...register("maxScore")}
        />
      </div>

      <Input
        label="Assignment Title"
        type="text"
        placeholder="e.g. Software Requirements Specification (SRS)"
        error={errors.title?.message}
        {...register("title")}
      />

      <div className="space-y-1.5">
        <label
          htmlFor="assignment-description"
          className="block text-sm font-medium text-slate-700"
        >
          Assignment Description &amp; Instructions
        </label>
        <textarea
          id="assignment-description"
          rows={5}
          placeholder="Provide clear instructions, deliverables, and submission requirements..."
          aria-invalid={Boolean(errors.description)}
          className={cn(
            "block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400",
            "transition-colors focus:outline-none focus:ring-2",
            errors.description
              ? "border-rose-500 focus:border-rose-500 focus:ring-rose-200"
              : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-100",
          )}
          {...register("description")}
        />
        {errors.description && (
          <p className="text-xs font-medium text-rose-600" role="alert">
            {errors.description.message}
          </p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 sm:items-end">
        <Input
          label="Submission Deadline"
          type="datetime-local"
          error={errors.dueDate?.message}
          {...register("dueDate")}
        />

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
            {...register("publishNow")}
          />
          <span className="font-medium">
            {mode === "create"
              ? "Publish immediately to students"
              : "Published to students"}
          </span>
        </label>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              : "flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
          }
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <Button type="submit" isLoading={isSubmitting}>
          {mode === "create" ? "Save Assignment" : "Save Changes"}
        </Button>
        <Link
          href="/lecturer/assignments"
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Back to My Assignments
        </Link>
      </div>
    </form>
  );
}
