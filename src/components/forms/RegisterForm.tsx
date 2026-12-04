"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Info } from "lucide-react";
import { registerSchema, type RegisterInput } from "@/lib/validations/auth.schema";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";

export function RegisterForm() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      role: "STUDENT",
    },
  });

  const onSubmit = async (data: RegisterInput) => {
    // Registration persistence is intentionally deferred until Prisma + PostgreSQL are connected.
    void data;
    setStatusMessage(
      "Registration validation passed. Account creation will be connected once the database and Auth.js are enabled.",
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <Input
        label="Full Name"
        type="text"
        autoComplete="name"
        placeholder="e.g. Alex Johnson"
        error={errors.fullName?.message}
        {...register("fullName")}
      />

      <Input
        label="University Email"
        type="email"
        autoComplete="email"
        placeholder="alex.johnson@university.edu"
        error={errors.email?.message}
        {...register("email")}
      />

      <div className="w-full space-y-1.5">
        <label
          htmlFor="register-role"
          className="block text-sm font-medium text-slate-700"
        >
          Account Role
        </label>
        <select
          id="register-role"
          aria-invalid={Boolean(errors.role)}
          className={cn(
            "block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900",
            "transition-colors focus:outline-none focus:ring-2",
            errors.role
              ? "border-rose-500 focus:border-rose-500 focus:ring-rose-200"
              : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-100",
          )}
          {...register("role")}
        >
          <option value="STUDENT">Student</option>
          <option value="LECTURER">Lecturer</option>
        </select>
        {errors.role ? (
          <p className="text-xs font-medium text-rose-600" role="alert">
            {errors.role.message}
          </p>
        ) : (
          <p className="text-xs text-slate-500">
            Self-registration is restricted to Student and Lecturer accounts. Administrator accounts are provisioned internally.
          </p>
        )}
      </div>

      <Input
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="new-password"
        placeholder="Minimum 8 characters"
        error={errors.password?.message}
        rightElement={
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        }
        {...register("password")}
      />

      <Input
        label="Confirm Password"
        type={showConfirmPassword ? "text" : "password"}
        autoComplete="new-password"
        placeholder="Re-enter your password"
        error={errors.confirmPassword?.message}
        rightElement={
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            aria-label={
              showConfirmPassword ? "Hide confirm password" : "Show confirm password"
            }
            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            {showConfirmPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        }
        {...register("confirmPassword")}
      />

      {statusMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-900"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
        Create Account
      </Button>

      <p className="text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-indigo-700 hover:text-indigo-800 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
