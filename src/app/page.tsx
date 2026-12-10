import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDashboardRoute } from "@/lib/auth-routes";
import { prisma } from "@/lib/prisma";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  FileUp,
  GraduationCap,
  MessageSquareCheck,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import styles from "./page.module.css";

const features = [
  {
    title: "Deadline Tracking",
    description:
      "Clear academic timelines help students prioritize upcoming coursework and avoid missed submissions.",
    icon: CalendarClock,
  },
  {
    title: "Assignment File Uploads",
    description:
      "Structured submission workflows let students upload files and verify submission status in one place.",
    icon: FileUp,
  },
  {
    title: "Lecturer Feedback & Grading",
    description:
      "Lecturers publish assignments, review submitted coursework, and deliver timely written feedback.",
    icon: MessageSquareCheck,
  },
  {
    title: "Role-Based Access Control",
    description:
      "Dedicated workspaces separate responsibilities across Student, Lecturer, and Administrator accounts.",
    icon: ShieldCheck,
  },
];

const roles = [
  {
    title: "Student",
    badge: "Coursework & Submissions",
    href: "/student",
    description:
      "View assigned coursework across enrolled modules, monitor upcoming deadlines, upload assignment files, and track grading status.",
    icon: GraduationCap,
  },
  {
    title: "Lecturer",
    badge: "Authoring & Evaluation",
    href: "/lecturer",
    description:
      "Create new academic assignments, configure submission deadlines, inspect student uploads, and provide constructive feedback.",
    icon: BookOpenCheck,
  },
  {
    title: "Admin",
    badge: "Account Governance",
    href: "/admin",
    description:
      "Manage university user accounts, assign or audit Student and Lecturer roles, and oversee platform access policies.",
    icon: Users,
  },
];

export default async function HomePage() {
  const session = await auth();
  if (session?.user?.id) {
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

      {/* Hero Section */}
      <section className={`border-b border-slate-200 bg-white ${styles.heroSurface}`}>
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="info" className="mb-4">
              Academic Coursework Portal
            </Badge>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Student Academic Assignment and Deadline Management System
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              A centralized academic portal designed to streamline assignment distribution,
              deadline visibility, file submissions, and lecturer feedback across your
              university department.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-800"
              >
                Login to Portal
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* System Overview */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Built for Clarity Across the Academic Term
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Instead of scattering coursework briefs and due dates across emails and
                chat threads, UniTrack brings assignment distribution, submissions, and
                grading together in one unified academic portal.
              </p>
            </div>
            <ul className="grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
              <li className="flex items-center gap-2.5 rounded-lg bg-slate-50 p-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>Centralized deadline management</span>
              </li>
              <li className="flex items-center gap-2.5 rounded-lg bg-slate-50 p-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>Verified academic submissions</span>
              </li>
              <li className="flex items-center gap-2.5 rounded-lg bg-slate-50 p-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>Dedicated role-based portals</span>
              </li>
              <li className="flex items-center gap-2.5 rounded-lg bg-slate-50 p-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                <span>Responsive desktop &amp; mobile UI</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Feature Section */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Core Platform Features
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Essential capabilities designed around university coursework workflows.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title}>
                <CardHeader>
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-slate-600">
                    {feature.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Role Descriptions */}
      <section className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Three Dedicated User Roles
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Dedicated portals tailored to each academic role across your institution.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {roles.map((role) => {
              const Icon = role.icon;
              return (
                <Card key={role.title} className="flex flex-col justify-between">
                  <div>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-800">
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <Badge>{role.badge}</Badge>
                      </div>
                      <CardTitle className="mt-4">{role.title}</CardTitle>
                      <CardDescription>{role.description}</CardDescription>
                    </CardHeader>
                  </div>
                  <CardContent className="pt-4">
                    <Link
                      href={role.href}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:text-indigo-800 hover:underline"
                    >
                      Open {role.title} Dashboard
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
