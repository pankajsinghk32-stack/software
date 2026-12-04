import type { Metadata } from "next";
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

export default function LoginPage() {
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
            <LoginForm />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
