import type { Metadata } from "next";
import { Navbar } from "@/components/layout/Navbar";
import { RegisterForm } from "@/components/forms/RegisterForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Register | UniTrack",
  description: "Create a Student or Lecturer account on UniTrack.",
};

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />
      <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-10 sm:px-6 sm:py-14">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Create your account</CardTitle>
            <CardDescription>
              Register as a Student or Lecturer to manage coursework and deadlines.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RegisterForm />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
