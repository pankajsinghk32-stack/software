"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSession, signIn, signOut } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { loginSchema, type LoginInput } from "@/lib/validations/auth.schema";
import { getDashboardRoute, isSafeRoleCallbackUrl } from "@/lib/auth-routes";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export interface LoginFormProps {
  callbackUrl?: string;
  initialError?: string;
  registered?: boolean;
}

function mapAuthError(errorCode?: string | null, code?: string | null): string {
  if (code === "account_deactivated" || errorCode === "AccountDeactivated") {
    return "Your account has been deactivated. Please contact an administrator.";
  }

  switch (errorCode) {
    case "CredentialsSignin":
      return "Invalid university email or password. Please verify your credentials and try again.";
    case "AccessDenied":
      return "Access denied. You do not have permission to view that portal.";
    case "SessionRequired":
      return "Please sign in to access your dashboard.";
    case "Configuration":
      return "Authentication service is misconfigured. Please contact an administrator.";
    default:
      return "Unable to sign in right now. Please check your credentials and try again.";
  }
}

export function LoginForm({
  callbackUrl,
  initialError,
  registered = false,
}: LoginFormProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    initialError ? mapAuthError(initialError) : null,
  );
  const [successMessage, setSuccessMessage] = useState<string | null>(
    registered ? "Account created successfully. Sign in to open your dashboard." : null,
  );

  useEffect(() => {
    if (initialError === "AccountDeactivated" || initialError === "SessionRequired") {
      void signOut({ redirect: false });
    }
  }, [initialError]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const result = await signIn("credentials", {
        email: data.email.trim(),
        password: data.password,
        redirect: false,
      });

      if (!result || result.error || !result.ok) {
        setErrorMessage(mapAuthError(result?.error ?? "CredentialsSignin", result?.code));
        return;
      }

      const session = await getSession();
      const role = session?.user?.role;

      if (!role) {
        setErrorMessage("Signed in, but failed to load your account role. Please try again.");
        return;
      }

      const targetRoute = isSafeRoleCallbackUrl(callbackUrl, role)
        ? callbackUrl
        : getDashboardRoute(role);

      router.replace(targetRoute);
      router.refresh();
    } catch {
      setErrorMessage("An unexpected error occurred while signing in. Please try again.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <Input
        label="University Email"
        type="email"
        autoComplete="email"
        placeholder="student@university.edu"
        error={errors.email?.message}
        {...register("email")}
      />

      <Input
        label="Password"
        type={showPassword ? "text" : "password"}
        autoComplete="current-password"
        placeholder="Enter your password"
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

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
        Sign In
      </Button>

      <p className="text-center text-sm text-slate-600">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-indigo-700 hover:text-indigo-800 hover:underline"
        >
          Register here
        </Link>
      </p>
    </form>
  );
}
