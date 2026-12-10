"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  lecturerProfileSchema,
  type LecturerProfileInput,
} from "@/lib/validations/assignment.schema";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { ApiResponse } from "@/types";

export interface LecturerProfileFormProps {
  initialFullName: string;
  email: string;
}

export function LecturerProfileForm({
  initialFullName,
  email,
}: LecturerProfileFormProps) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LecturerProfileInput>({
    resolver: zodResolver(lecturerProfileSchema),
    defaultValues: {
      fullName: initialFullName,
    },
  });

  const onSubmit = async (values: LecturerProfileInput) => {
    setFeedback(null);

    try {
      const response = await fetch("/api/lecturer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as ApiResponse<{ fullName: string } | null>;
      if (!response.ok || !payload.success) {
        setFeedback({
          type: "error",
          message: payload.message || "Unable to update profile.",
        });
        return;
      }

      setFeedback({
        type: "success",
        message: "Your profile has been updated.",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "An unexpected error occurred while updating your profile.",
      });
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Input
        label="Full Name"
        type="text"
        error={errors.fullName?.message}
        {...register("fullName")}
      />

      <Input label="University Email" type="email" value={email} disabled />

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

      <Button type="submit" isLoading={isSubmitting}>
        Save Profile
      </Button>
    </form>
  );
}
