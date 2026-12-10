import fs from "node:fs/promises";
import path from "node:path";
import { computeStudentTrackingStatus } from "@/lib/assignment-status";
import { prisma } from "@/lib/prisma";
import { validateUploadMetadata } from "@/lib/upload-validation";
import { studentSubmissionNotesSchema } from "@/lib/validations/assignment.schema";
import type { ServiceResult } from "@/services/user.service";
import type {
  StudentAssignmentDetail,
  StudentDashboardData,
  StudentModuleSummary,
  StudentSubmissionDetail,
} from "@/types";

const SUBMISSION_STORAGE_ROOT = path.resolve(process.cwd(), "storage", "submissions");
const MODULE_STORAGE_ROOT = path.resolve(process.cwd(), "storage", "modules");
const ASSIGNMENT_STORAGE_ROOT = path.resolve(process.cwd(), "storage", "assignments");

function mapSubmissionDetail(
  sub: {
    id: string;
    assignmentId: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    notes: string | null;
    status: "SUBMITTED" | "LATE" | "GRADED";
    submittedAt: Date;
    feedback: {
      id: string;
      submissionId: string;
      score: number | null;
      comments: string;
      createdAt: Date;
      updatedAt: Date;
    } | null;
  },
  assignment: {
    title: string;
    dueDate: Date;
    maxScore: number;
    module: { code: string; title: string };
    lecturer: { fullName: string };
  },
): StudentSubmissionDetail {
  return {
    id: sub.id,
    assignmentId: sub.assignmentId,
    assignmentTitle: assignment.title,
    assignmentDueDate: assignment.dueDate.toISOString(),
    maxScore: assignment.maxScore,
    moduleCode: assignment.module.code,
    moduleTitle: assignment.module.title,
    lecturerName: assignment.lecturer.fullName,
    fileName: sub.fileName,
    fileSize: sub.fileSize,
    mimeType: sub.mimeType,
    notes: sub.notes,
    status: sub.status,
    isLate:
      sub.status === "LATE" ||
      sub.submittedAt.getTime() > assignment.dueDate.getTime(),
    submittedAt: sub.submittedAt.toISOString(),
    feedback: sub.feedback
      ? {
          id: sub.feedback.id,
          submissionId: sub.feedback.submissionId,
          score: sub.feedback.score,
          comments: sub.feedback.comments,
          createdAt: sub.feedback.createdAt.toISOString(),
          updatedAt: sub.feedback.updatedAt.toISOString(),
        }
      : null,
  };
}

export async function listStudentEnrolledModules(
  studentId: string,
): Promise<StudentModuleSummary[]> {
  const enrollments = await prisma.moduleEnrollment.findMany({
    where: { studentId },
    include: {
      module: {
        include: {
          lecturer: { select: { fullName: true, email: true } },
          assignments: {
            where: { status: "PUBLISHED" },
            select: { id: true },
          },
        },
      },
    },
    orderBy: [{ module: { code: "asc" } }, { enrolledAt: "desc" }],
  });

  return enrollments.map((enrollment) => ({
    id: enrollment.module.id,
    code: enrollment.module.code,
    title: enrollment.module.title,
    description: enrollment.module.description,
    semester: enrollment.module.semester,
    lecturerName: enrollment.module.lecturer.fullName,
    lecturerEmail: enrollment.module.lecturer.email,
    materialFileName: enrollment.module.materialFileName,
    materialFileSize: enrollment.module.materialFileSize,
    publishedAssignmentCount: enrollment.module.assignments.length,
    enrolledAt: enrollment.enrolledAt.toISOString(),
  }));
}

export async function getStudentModuleMaterial(
  studentId: string,
  moduleId: string,
): Promise<
  | { ok: true; fileName: string; mimeType: string; buffer: Buffer }
  | { ok: false; status: number; message: string }
> {
  const enrollment = await prisma.moduleEnrollment.findUnique({
    where: {
      moduleId_studentId: {
        moduleId,
        studentId,
      },
    },
    include: {
      module: {
        select: {
          materialFileName: true,
          materialFilePath: true,
          materialMimeType: true,
        },
      },
    },
  });

  if (!enrollment) {
    return {
      ok: false,
      status: 404,
      message: "Module not found or you are not enrolled in this module.",
    };
  }

  const mod = enrollment.module;
  if (!mod.materialFilePath || !mod.materialFileName) {
    return {
      ok: false,
      status: 404,
      message: "No module material file has been uploaded for this module.",
    };
  }

  const resolvedPath = path.resolve(MODULE_STORAGE_ROOT, mod.materialFilePath);
  const rel = path.relative(MODULE_STORAGE_ROOT, resolvedPath);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    return { ok: false, status: 403, message: "Invalid file path." };
  }

  try {
    const buffer = await fs.readFile(resolvedPath);
    return {
      ok: true,
      fileName: path.basename(mod.materialFileName),
      mimeType: mod.materialMimeType || "application/octet-stream",
      buffer,
    };
  } catch {
    return {
      ok: false,
      status: 404,
      message: "Module material file is not available on storage.",
    };
  }
}

export async function listStudentPublishedAssignments(
  studentId: string,
): Promise<StudentAssignmentDetail[]> {
  const now = new Date();
  const rows = await prisma.assignment.findMany({
    where: {
      status: "PUBLISHED",
      module: {
        enrollments: {
          some: { studentId },
        },
      },
    },
    include: {
      module: {
        select: {
          id: true,
          code: true,
          title: true,
          materialFileName: true,
        },
      },
      lecturer: { select: { fullName: true } },
      submissions: {
        where: { studentId },
        include: { feedback: true },
        take: 1,
      },
    },
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
  });

  return rows.map((row) => {
    const sub = row.submissions[0] ?? null;
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      dueDate: row.dueDate.toISOString(),
      maxScore: row.maxScore,
      publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      materialFileName: row.materialFileName,
      materialFileSize: row.materialFileSize,
      moduleId: row.module.id,
      moduleCode: row.module.code,
      moduleTitle: row.module.title,
      moduleMaterialFileName: row.module.materialFileName,
      lecturerName: row.lecturer.fullName,
      trackingStatus: computeStudentTrackingStatus({
        dueDate: row.dueDate,
        submission: sub
          ? {
              submittedAt: sub.submittedAt,
              status: sub.status,
              hasFeedback: Boolean(sub.feedback),
            }
          : null,
        now,
      }),
      submission: sub ? mapSubmissionDetail(sub, row) : null,
    };
  });
}

export async function getStudentAssignmentDetail(
  studentId: string,
  assignmentId: string,
): Promise<StudentAssignmentDetail | null> {
  const now = new Date();
  const row = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      status: "PUBLISHED",
      module: {
        enrollments: {
          some: { studentId },
        },
      },
    },
    include: {
      module: {
        select: {
          id: true,
          code: true,
          title: true,
          materialFileName: true,
        },
      },
      lecturer: { select: { fullName: true } },
      submissions: {
        where: { studentId },
        include: { feedback: true },
        take: 1,
      },
    },
  });

  if (!row) {
    return null;
  }

  const sub = row.submissions[0] ?? null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    dueDate: row.dueDate.toISOString(),
    maxScore: row.maxScore,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    materialFileName: row.materialFileName,
    materialFileSize: row.materialFileSize,
    moduleId: row.module.id,
    moduleCode: row.module.code,
    moduleTitle: row.module.title,
    moduleMaterialFileName: row.module.materialFileName,
    lecturerName: row.lecturer.fullName,
    trackingStatus: computeStudentTrackingStatus({
      dueDate: row.dueDate,
      submission: sub
        ? {
            submittedAt: sub.submittedAt,
            status: sub.status,
            hasFeedback: Boolean(sub.feedback),
          }
        : null,
      now,
    }),
    submission: sub ? mapSubmissionDetail(sub, row) : null,
  };
}

export async function getStudentAssignmentMaterial(
  studentId: string,
  assignmentId: string,
  mode: "auto" | "attachment" | "brief" = "auto",
): Promise<
  | { ok: true; fileName: string; mimeType: string; buffer: Buffer }
  | { ok: false; status: number; message: string }
> {
  const assignment = await prisma.assignment.findFirst({
    where: {
      id: assignmentId,
      status: "PUBLISHED",
      module: {
        enrollments: {
          some: { studentId },
        },
      },
    },
    include: {
      module: { select: { code: true, title: true } },
      lecturer: { select: { fullName: true } },
    },
  });

  if (!assignment) {
    return {
      ok: false,
      status: 404,
      message: "Published assignment not found or you are not enrolled in this module.",
    };
  }

  if (mode === "attachment" || (mode === "auto" && assignment.materialFilePath)) {
    if (!assignment.materialFilePath || !assignment.materialFileName) {
      return {
        ok: false,
        status: 404,
        message: "No attachment file has been uploaded for this assignment.",
      };
    }

    const resolvedPath = path.resolve(ASSIGNMENT_STORAGE_ROOT, assignment.materialFilePath);
    const rel = path.relative(ASSIGNMENT_STORAGE_ROOT, resolvedPath);
    if (rel.startsWith("..") || path.isAbsolute(rel)) {
      return { ok: false, status: 403, message: "Invalid file path." };
    }

    try {
      const buffer = await fs.readFile(resolvedPath);
      return {
        ok: true,
        fileName: path.basename(assignment.materialFileName),
        mimeType: assignment.materialMimeType || "application/octet-stream",
        buffer,
      };
    } catch {
      return {
        ok: false,
        status: 404,
        message: "Assignment attachment file is not available on storage.",
      };
    }
  }

  const safeSlug = assignment.title
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 60);
  const fileName = `${assignment.module.code}_${safeSlug || "Assignment"}_Brief.txt`;

  const briefContent = [
    "============================================================",
    "UNITRACK ACADEMIC ASSIGNMENT BRIEF",
    "============================================================",
    `Module:       ${assignment.module.code} — ${assignment.module.title}`,
    `Assignment:   ${assignment.title}`,
    `Lecturer:     ${assignment.lecturer.fullName}`,
    `Due Date:     ${assignment.dueDate.toUTCString()}`,
    `Maximum Marks:${assignment.maxScore}`,
    "",
    "Instructions & Description:",
    "------------------------------------------------------------",
    assignment.description,
    "",
  ].join("\n");

  return {
    ok: true,
    fileName,
    mimeType: "text/plain; charset=utf-8",
    buffer: Buffer.from(briefContent, "utf8"),
  };
}

export async function listStudentSubmissions(
  studentId: string,
): Promise<StudentSubmissionDetail[]> {
  const rows = await prisma.submission.findMany({
    where: { studentId },
    include: {
      assignment: {
        select: {
          title: true,
          dueDate: true,
          maxScore: true,
          module: { select: { code: true, title: true } },
          lecturer: { select: { fullName: true } },
        },
      },
      feedback: true,
    },
    orderBy: { submittedAt: "desc" },
  });

  return rows.map((row) => mapSubmissionDetail(row, row.assignment));
}

export async function submitStudentAssignment(
  studentId: string,
  input: {
    assignmentId: string;
    notes?: string;
    file: File;
  },
): Promise<ServiceResult<StudentSubmissionDetail | null>> {
  const parsedNotes = studentSubmissionNotesSchema.safeParse({
    assignmentId: input.assignmentId,
    notes: input.notes,
  });

  if (!parsedNotes.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsedNotes.error.issues) {
      const key = issue.path[0] ? String(issue.path[0]) : "_root";
      errors[key] = [...(errors[key] ?? []), issue.message];
    }
    return {
      success: false,
      status: 400,
      message: parsedNotes.error.issues[0]?.message || "Invalid submission details.",
      errors,
      data: null,
    };
  }

  const fileCheck = validateUploadMetadata({
    name: input.file.name,
    size: input.file.size,
  });
  if (!fileCheck.ok) {
    return {
      success: false,
      status: 400,
      message: fileCheck.message,
      errors: { file: [fileCheck.message] },
      data: null,
    };
  }

  const assignment = await prisma.assignment.findFirst({
    where: {
      id: parsedNotes.data.assignmentId,
      status: "PUBLISHED",
      module: {
        enrollments: {
          some: { studentId },
        },
      },
    },
    include: {
      module: { select: { code: true, title: true } },
      lecturer: { select: { fullName: true } },
      submissions: {
        where: { studentId },
        include: { feedback: true },
        take: 1,
      },
    },
  });

  if (!assignment) {
    return {
      success: false,
      status: 404,
      message: "Published assignment not found or you are not enrolled in this module.",
      data: null,
    };
  }

  const existing = assignment.submissions[0] ?? null;
  if (existing && (existing.status === "GRADED" || existing.feedback)) {
    return {
      success: false,
      status: 409,
      message: "This assignment has already been graded and cannot be resubmitted.",
      data: null,
    };
  }

  const relPath = `${assignment.id}/${studentId}_${Date.now()}_${fileCheck.safeName}`;
  const targetPath = path.resolve(SUBMISSION_STORAGE_ROOT, relPath);
  const relativeCheck = path.relative(SUBMISSION_STORAGE_ROOT, targetPath);
  if (relativeCheck.startsWith("..") || path.isAbsolute(relativeCheck)) {
    return {
      success: false,
      status: 400,
      message: "Invalid file path.",
      data: null,
    };
  }

  const bytes = Buffer.from(await input.file.arrayBuffer());
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, bytes);

  const submittedAt = new Date();
  const isLate = submittedAt.getTime() > assignment.dueDate.getTime();
  const computedStatus = isLate ? "LATE" : "SUBMITTED";
  const mimeType = input.file.type || "application/octet-stream";

  const saved = await prisma.submission.upsert({
    where: {
      assignmentId_studentId: {
        assignmentId: assignment.id,
        studentId,
      },
    },
    update: {
      fileName: fileCheck.safeName,
      filePath: relPath,
      mimeType,
      fileSize: bytes.byteLength,
      notes: parsedNotes.data.notes || null,
      status: computedStatus,
      submittedAt,
    },
    create: {
      assignmentId: assignment.id,
      studentId,
      fileName: fileCheck.safeName,
      filePath: relPath,
      mimeType,
      fileSize: bytes.byteLength,
      notes: parsedNotes.data.notes || null,
      status: computedStatus,
      submittedAt,
    },
    include: { feedback: true },
  });

  if (existing && existing.filePath !== relPath) {
    const oldPath = path.resolve(SUBMISSION_STORAGE_ROOT, existing.filePath);
    const oldRel = path.relative(SUBMISSION_STORAGE_ROOT, oldPath);
    if (!oldRel.startsWith("..") && !path.isAbsolute(oldRel)) {
      await fs.rm(oldPath, { force: true }).catch(() => {});
    }
  }

  return {
    success: true,
    status: existing ? 200 : 201,
    message: isLate
      ? "Assignment uploaded (marked as submitted late)."
      : "Assignment uploaded successfully.",
    data: mapSubmissionDetail(saved, assignment),
  };
}

export async function getStudentSubmissionFile(
  studentId: string,
  submissionId: string,
): Promise<
  | { ok: true; fileName: string; mimeType: string; buffer: Buffer }
  | { ok: false; status: number; message: string }
> {
  const submission = await prisma.submission.findFirst({
    where: { id: submissionId, studentId },
    select: { fileName: true, filePath: true, mimeType: true },
  });

  if (!submission) {
    return {
      ok: false,
      status: 404,
      message: "Submission not found or you do not have access to it.",
    };
  }

  const resolvedPath = path.resolve(SUBMISSION_STORAGE_ROOT, submission.filePath);
  const rel = path.relative(SUBMISSION_STORAGE_ROOT, resolvedPath);
  if (rel.startsWith("..") || path.isAbsolute(rel)) {
    return { ok: false, status: 403, message: "Invalid file path." };
  }

  try {
    const buffer = await fs.readFile(resolvedPath);
    return {
      ok: true,
      fileName: path.basename(submission.fileName),
      mimeType: submission.mimeType || "application/octet-stream",
      buffer,
    };
  } catch {
    return {
      ok: false,
      status: 404,
      message: "Submitted file could not be located on storage.",
    };
  }
}

export async function getStudentDashboardData(
  studentId: string,
): Promise<StudentDashboardData> {
  const [modules, assignments, submissions] = await Promise.all([
    listStudentEnrolledModules(studentId),
    listStudentPublishedAssignments(studentId),
    listStudentSubmissions(studentId),
  ]);

  const pendingAssignments = assignments.filter(
    (a) => a.trackingStatus === "PENDING",
  ).length;
  const overdueWork = assignments.filter(
    (a) => a.trackingStatus === "OVERDUE",
  ).length;
  const submittedAssignments = assignments.filter(
    (a) =>
      a.trackingStatus === "SUBMITTED" ||
      a.trackingStatus === "SUBMITTED_LATE" ||
      a.trackingStatus === "GRADED",
  ).length;
  const gradedAssignments = assignments.filter(
    (a) => a.trackingStatus === "GRADED",
  ).length;
  const upcomingDeadlines = assignments.filter(
    (a) => a.trackingStatus === "PENDING",
  ).length;

  return {
    stats: {
      enrolledModules: modules.length,
      totalAssignments: assignments.length,
      pendingAssignments: pendingAssignments + overdueWork,
      submittedAssignments,
      gradedAssignments,
      upcomingDeadlines,
      overdueWork,
    },
    modules,
    assignments,
    submissions,
  };
}
