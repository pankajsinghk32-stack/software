import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDashboardRoute } from "@/lib/auth-routes";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/layout/Navbar";
import { LoginForm } from "@/components/forms/LoginForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Login | UniTrack",
  description: "Sign in to the Student Academic Assignment and Deadline Management System.",
};

interface LoginPageProps {
  searchParams: Promise<{
    callbackUrl?: string;
    error?: string;
    registered?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [session, params] = await Promise.all([auth(), searchParams]);

  if (session?.user?.id && !params.error) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { isActive: true, role: true },
    });
    if (dbUser?.isActive) {
      redirect(getDashboardRoute(dbUser.role));
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Sign in to UniTrack</CardTitle>
            <CardDescription>
              Access your Student, Lecturer, or Administrator portal.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <LoginForm
              callbackUrl={params.callbackUrl}
              initialError={params.error}
              registered={params.registered === "1"}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
