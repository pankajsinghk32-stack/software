import fs from "node:fs/promises";
import path from "node:path";
import {
  computeAssignmentStatus,
  computeStudentTrackingStatus,
} from "@/lib/assignment-status";
import { prisma } from "@/lib/prisma";
import { validateModuleMaterialMetadata } from "@/lib/upload-validation";
import type {
  CreateAssignmentInput,
  LecturerCreateAssignmentInput,
  LecturerUpdateAssignmentInput,
} from "@/lib/validations/assignment.schema";
import { listLecturerModules } from "@/services/module.service";
import type { ServiceResult } from "@/services/user.service";
import type {
  AssignmentPublishStatus,
  AssignmentStudentTrackingRow,
  AssignmentSummary,
  LecturerAssignmentDetail,
  LecturerDashboardData,
  LecturerSubmissionRecord,
} from "@/types";

export { computeAssignmentStatus, computeStudentTrackingStatus };

const ASSIGNMENT_STORAGE_ROOT = path.resolve(process.cwd(), "storage", "assignments");

async function saveAssignmentMaterialFile(
  assignmentId: string,
  file: File,
  safeName: string,
): Promise<{
  materialFileName: string;
  materialFilePath: string;
  materialMimeType: string;
  materialFileSize: number;
}> {
  const relPath = `${assignmentId}/${Date.now()}_${safeName}`;
  const targetPath = path.resolve(ASSIGNMENT_STORAGE_ROOT, relPath);
  const relCheck = path.relative(ASSIGNMENT_STORAGE_ROOT, targetPath);
  if (relCheck.startsWith("..") || path.isAbsolute(relCheck)) {
    throw new Error("Invalid assignment material file path.");
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, bytes);

  return {
    materialFileName: safeName,
    materialFilePath: relPath,
    materialMimeType: file.type || "application/octet-stream",
    materialFileSize: bytes.byteLength,
  };
}

async function removeStoredAssignmentFile(materialFilePath: string | null) {
  if (!materialFilePath) return;
  const target = path.resolve(ASSIGNMENT_STORAGE_ROOT, materialFilePath);
  const rel = path.relative(ASSIGNMENT_STORAGE_ROOT, target);
  if (!rel.startsWith("..") && !path.isAbsolute(rel)) {
    await fs.rm(target, { force: true }).catch(() => {});
  }
}

export interface ServicePlaceholderResult<T> {
  implemented: boolean;
  message: string;
  data?: T;
}

export async function listAssignments(): Promise<ServicePlaceholderResult<AssignmentSummary[]>> {
  return {
    implemented: false,
    message: "Assignments endpoint placeholder: database connection is not configured yet.",
    data: [],
  };
}

export async function createAssignment(
  input: CreateAssignmentInput,
): Promise<ServicePlaceholderResult<null>> {
  void input;
  return {
    implemented: false,
    message: "Assignment creation is not implemented yet; no data was saved.",
    data: null,
  };
}

function mapAssignmentDetail(
  assignment: {
    id: string;
    title: string;
    description: string;
    dueDate: Date;
    maxScore: number;
    status: AssignmentPublishStatus;
    publishedAt: Date | null;
    materialFileName: string | null;
    materialFileSize: number | null;
    moduleId: string;
    createdAt: Date;
    updatedAt: Date;
    module: {
      code: string;
      title: string;
      enrollments: Array<{ studentId: string }>;
    };
    submissions: Array<{
      studentId: string;
      status: "SUBMITTED" | "LATE" | "GRADED";
      submittedAt: Date;
      feedback: { id: string } | null;
    }>;
  },
  now: Date = new Date(),
): LecturerAssignmentDetail {
  const computedStatus = computeAssignmentStatus(assignment.status, assignment.dueDate, now);
  const enrolledStudentIds = new Set(assignment.module.enrollments.map((e) => e.studentId));
  const submittedStudentIds = new Set(assignment.submissions.map((s) => s.studentId));

  let unsubmittedCount = 0;
  for (const studentId of enrolledStudentIds) {
    if (!submittedStudentIds.has(studentId)) {
      unsubmittedCount += 1;
    }
  }

  const isPastDue = now.getTime() > assignment.dueDate.getTime();
  const pendingStudentCount =
    assignment.status === "PUBLISHED" && !isPastDue ? unsubmittedCount : 0;
  const overdueStudentCount =
    assignment.status === "PUBLISHED" && isPastDue ? unsubmittedCount : 0;

  const lateSubmissionCount = assignment.submissions.filter(
    (s) => s.status === "LATE" || s.submittedAt.getTime() > assignment.dueDate.getTime(),
  ).length;
  const gradedCount = assignment.submissions.filter(
    (s) => s.status === "GRADED" || Boolean(s.feedback),
  ).length;

  return {
    id: assignment.id,
    title: assignment.title,
    description: assignment.description,
    dueDate: assignment.dueDate.toISOString(),
    maxScore: assignment.maxScore,
    publishStatus: assignment.status,
    computedStatus,
    publishedAt: assignment.publishedAt ? assignment.publishedAt.toISOString() : null,
    materialFileName: assignment.materialFileName,
    materialFileSize: assignment.materialFileSize,
    moduleId: assignment.moduleId,
    moduleCode: assignment.module.code,
    moduleTitle: assignment.module.title,
    enrolledCount: enrolledStudentIds.size,
    submissionCount: assignment.submissions.length,
    lateSubmissionCount,
    gradedCount,
    pendingReviewCount: assignment.submissions.length - gradedCount,
    pendingStudentCount,
    overdueStudentCount,
    createdAt: assignment.createdAt.toISOString(),
    updatedAt: assignment.updatedAt.toISOString(),
  };
}

const LECTURER_ASSIGNMENT_INCLUDE = {
  module: {
    select: {
      code: true,
      title: true,
      enrollments: { select: { studentId: true } },
    },
  },
  submissions: {
    select: {
      studentId: true,
      status: true,
      submittedAt: true,
      feedback: { select: { id: true } },
    },
  },
} as const;

export async function listLecturerAssignments(
  lecturerId: string,
  filters?: { moduleId?: string; status?: string },
): Promise<LecturerAssignmentDetail[]> {
  const now = new Date();
  const rows = await prisma.assignment.findMany({
    where: {
      lecturerId,
      ...(filters?.moduleId ? { moduleId: filters.moduleId } : {}),
    },
    include: LECTURER_ASSIGNMENT_INCLUDE,
    orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }],
  });

  const mapped = rows.map((row) => mapAssignmentDetail(row, now));

  if (filters?.status && filters.status !== "ALL") {
    return mapped.filter((item) => item.computedStatus === filters.status);
  }

  return mapped;
}

export async function getLecturerAssignmentDetail(
  lecturerId: string,
  assignmentId: string,
): Promise<{
  assignment: LecturerAssignmentDetail;
  trackingRows: AssignmentStudentTrackingRow[];
} | null> {
  const now = new Date();
  const row = await prisma.assignment.findFirst({
    where: { id: assignmentId, lecturerId },
    include: {
      module: {
        select: {
          code: true,
          title: true,
          enrollments: {
            include: {
              student: {
                select: { id: true, fullName: true, email: true, isActive: true },
              },
            },
            orderBy: { student: { fullName: "asc" } },
          },
        },
      },
      submissions: {
        include: {
          student: {
            select: { id: true, fullName: true, email: true },
          },
          feedback: {
            select: { id: true, score: true },
          },
        },
      },
    },
  });

  if (!row) {
    return null;
  }

  const assignment = mapAssignmentDetail(row, now);
  const submissionByStudent = new Map(row.submissions.map((s) => [s.studentId, s]));
  const trackingRows: AssignmentStudentTrackingRow[] = [];

  for (const enrollment of row.module.enrollments) {
    const sub = submissionByStudent.get(enrollment.student.id) ?? null;
    trackingRows.push({
      studentId: enrollment.student.id,
      studentName: enrollment.student.fullName,
      studentEmail: enrollment.student.email,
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
      submissionId: sub?.id ?? null,
      fileName: sub?.fileName ?? null,
      submittedAt: sub ? sub.submittedAt.toISOString() : null,
      score: sub?.feedback?.score ?? null,
      hasFeedback: Boolean(sub?.feedback),
    });
  }

  for (const sub of row.submissions) {
    if (!trackingRows.some((t) => t.studentId === sub.studentId)) {
      trackingRows.push({
        studentId: sub.student.id,
        studentName: sub.student.fullName,
        studentEmail: sub.student.email,
        trackingStatus: computeStudentTrackingStatus({
          dueDate: row.dueDate,
          submission: {
            submittedAt: sub.submittedAt,
            status: sub.status,
            hasFeedback: Boolean(sub.feedback),
          },
          now,
        }),
        submissionId: sub.id,
        fileName: sub.fileName,
        submittedAt: sub.submittedAt.toISOString(),
        score: sub.feedback?.score ?? null,
        hasFeedback: Boolean(sub.feedback),
      });
    }
  }

  return { assignment, trackingRows };
}

export async function createLecturerAssignment(
  lecturerId: string,
  input: LecturerCreateAssignmentInput,
  materialFile?: File | null,
): Promise<ServiceResult<LecturerAssignmentDetail | null>> {
  const ownedModule = await prisma.module.findFirst({
    where: { id: input.moduleId, lecturerId },
    select: { id: true },
  });

  if (!ownedModule) {
    return {
      success: false,
      status: 403,
      message: "You can only create assignments for modules assigned to you.",
      errors: {
        moduleId: ["Please select a module assigned to your account."],
      },
      data: null,
    };
  }

  let validatedSafeName: string | null = null;
  if (materialFile) {
    const fileCheck = validateModuleMaterialMetadata({
      name: materialFile.name,
      size: materialFile.size,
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
    validatedSafeName = fileCheck.safeName;
  }

  const parsedDueDate = new Date(input.dueDate);
  if (Number.isNaN(parsedDueDate.getTime())) {
    return {
      success: false,
      status: 400,
      message: "Invalid deadline date and time.",
      errors: { dueDate: ["Please provide a valid deadline date and time."] },
      data: null,
    };
  }

  const publishStatus = input.publishNow ? "PUBLISHED" : "DRAFT";

  const created = await prisma.assignment.create({
    data: {
      title: input.title.trim(),
      description: input.description.trim(),
      dueDate: parsedDueDate,
      maxScore: input.maxScore,
      status: publishStatus,
      publishedAt: input.publishNow ? new Date() : null,
      moduleId: ownedModule.id,
      lecturerId,
    },
    include: LECTURER_ASSIGNMENT_INCLUDE,
  });

  if (materialFile && validatedSafeName) {
    try {
      const savedFile = await saveAssignmentMaterialFile(
        created.id,
        materialFile,
        validatedSafeName,
      );
      const updated = await prisma.assignment.update({
        where: { id: created.id },
        data: savedFile,
        include: LECTURER_ASSIGNMENT_INCLUDE,
      });
      return {
        success: true,
        status: 201,
        message: input.publishNow
          ? "Assignment created and published."
          : "Assignment saved as draft.",
        data: mapAssignmentDetail(updated),
      };
    } catch (error) {
      await prisma.assignment.delete({ where: { id: created.id } }).catch(() => {});
      await fs
        .rm(path.join(ASSIGNMENT_STORAGE_ROOT, created.id), {
          recursive: true,
          force: true,
        })
        .catch(() => {});
      throw error;
    }
  }

  return {
    success: true,
    status: 201,
    message: input.publishNow
      ? "Assignment created and published."
      : "Assignment saved as draft.",
    data: mapAssignmentDetail(created),
  };
}

export async function updateLecturerAssignment(
  lecturerId: string,
  assignmentId: string,
  input: LecturerUpdateAssignmentInput,
  options?: { materialFile?: File | null; removeFile?: boolean },
): Promise<ServiceResult<LecturerAssignmentDetail | null>> {
  const existing = await prisma.assignment.findFirst({
    where: { id: assignmentId, lecturerId },
    select: { id: true, status: true, publishedAt: true, materialFilePath: true },
  });

  if (!existing) {
    return {
      success: false,
      status: 404,
      message: "Assignment not found or you do not have permission to edit it.",
      data: null,
    };
  }

  const ownedModule = await prisma.module.findFirst({
    where: { id: input.moduleId, lecturerId },
    select: { id: true },
  });

  if (!ownedModule) {
    return {
      success: false,
      status: 403,
      message: "You can only assign coursework to modules assigned to you.",
      errors: {
        moduleId: ["Please select a module assigned to your account."],
      },
      data: null,
    };
  }

  let savedFileData: {
    materialFileName: string | null;
    materialFilePath: string | null;
    materialMimeType: string | null;
    materialFileSize: number | null;
  } | null = null;

  if (options?.materialFile) {
    const fileCheck = validateModuleMaterialMetadata({
      name: options.materialFile.name,
      size: options.materialFile.size,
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
    savedFileData = await saveAssignmentMaterialFile(
      existing.id,
      options.materialFile,
      fileCheck.safeName,
    );
  } else if (options?.removeFile) {
    savedFileData = {
      materialFileName: null,
      materialFilePath: null,
      materialMimeType: null,
      materialFileSize: null,
    };
  }

  const parsedDueDate = new Date(input.dueDate);
  const nextStatus = input.status ?? existing.status;
  const nextPublishedAt =
    nextStatus === "PUBLISHED" ? existing.publishedAt ?? new Date() : null;

  const updated = await prisma.assignment.update({
    where: { id: assignmentId },
    data: {
      title: input.title.trim(),
      description: input.description.trim(),
      dueDate: parsedDueDate,
      maxScore: input.maxScore,
      moduleId: ownedModule.id,
      status: nextStatus,
      publishedAt: nextPublishedAt,
      ...(savedFileData ?? {}),
    },
    include: LECTURER_ASSIGNMENT_INCLUDE,
  });

  if (savedFileData && existing.materialFilePath) {
    await removeStoredAssignmentFile(existing.materialFilePath);
  }

  return {
    success: true,
    status: 200,
    message: "Assignment updated successfully.",
    data: mapAssignmentDetail(updated),
  };
}

export async function getLecturerAssignmentMaterialFile(
  lecturerId: string,
  assignmentId: string,
): Promise<
  | { ok: true; fileName: string; mimeType: string; buffer: Buffer }
  | { ok: false; status: number; message: string }
> {
  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, lecturerId },
    select: {
      materialFileName: true,
      materialFilePath: true,
      materialMimeType: true,
    },
  });

  if (!assignment || !assignment.materialFilePath || !assignment.materialFileName) {
    return {
      ok: false,
      status: 404,
      message: "Assignment attachment file not found.",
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

export async function setLecturerAssignmentPublishState(
  lecturerId: string,
  assignmentId: string,
  publish: boolean,
): Promise<ServiceResult<LecturerAssignmentDetail | null>> {
  const existing = await prisma.assignment.findFirst({
    where: { id: assignmentId, lecturerId },
    select: { id: true },
  });

  if (!existing) {
    return {
      success: false,
      status: 404,
      message: "Assignment not found or you do not have permission to modify it.",
      data: null,
    };
  }

  const updated = await prisma.assignment.update({
    where: { id: assignmentId },
    data: {
      status: publish ? "PUBLISHED" : "DRAFT",
      publishedAt: publish ? new Date() : null,
    },
    include: LECTURER_ASSIGNMENT_INCLUDE,
  });

  return {
    success: true,
    status: 200,
    message: publish ? "Assignment published to students." : "Assignment moved to drafts.",
    data: mapAssignmentDetail(updated),
  };
}

export async function deleteLecturerAssignment(
  lecturerId: string,
  assignmentId: string,
): Promise<ServiceResult<null>> {
  const existing = await prisma.assignment.findFirst({
    where: { id: assignmentId, lecturerId },
    select: { id: true },
  });

  if (!existing) {
    return {
      success: false,
      status: 404,
      message: "Assignment not found or you do not have permission to delete it.",
      data: null,
    };
  }

  await prisma.assignment.delete({
    where: { id: assignmentId },
  });

  await fs
    .rm(path.join(ASSIGNMENT_STORAGE_ROOT, existing.id), {
      recursive: true,
      force: true,
    })
    .catch(() => {});

  return {
    success: true,
    status: 200,
    message: "Assignment deleted successfully.",
    data: null,
  };
}

export async function getLecturerDashboardData(
  lecturerId: string,
): Promise<LecturerDashboardData> {
  const [modules, assignments, submissions] = await Promise.all([
    listLecturerModules(lecturerId),
    listLecturerAssignments(lecturerId),
    prisma.submission.findMany({
      where: {
        assignment: { lecturerId },
      },
      include: {
        student: { select: { id: true, fullName: true, email: true } },
        assignment: {
          select: {
            id: true,
            title: true,
            dueDate: true,
            maxScore: true,
            module: { select: { id: true, code: true, title: true } },
          },
        },
        feedback: true,
      },
      orderBy: { submittedAt: "desc" },
      take: 10,
    }),
  ]);

  const recentSubmissions: LecturerSubmissionRecord[] = submissions.map((s) => ({
    id: s.id,
    assignmentId: s.assignment.id,
    assignmentTitle: s.assignment.title,
    assignmentDueDate: s.assignment.dueDate.toISOString(),
    maxScore: s.assignment.maxScore,
    moduleId: s.assignment.module.id,
    moduleCode: s.assignment.module.code,
    moduleTitle: s.assignment.module.title,
    studentId: s.student.id,
    studentName: s.student.fullName,
    studentEmail: s.student.email,
    fileName: s.fileName,
    fileSize: s.fileSize,
    mimeType: s.mimeType,
    notes: s.notes,
    status: s.status,
    isLate:
      s.status === "LATE" ||
      s.submittedAt.getTime() > s.assignment.dueDate.getTime(),
    submittedAt: s.submittedAt.toISOString(),
    feedback: s.feedback
      ? {
          id: s.feedback.id,
          submissionId: s.feedback.submissionId,
          score: s.feedback.score,
          comments: s.feedback.comments,
          createdAt: s.feedback.createdAt.toISOString(),
          updatedAt: s.feedback.updatedAt.toISOString(),
        }
      : null,
  }));

  const totalSubmissions = assignments.reduce((acc, a) => acc + a.submissionCount, 0);
  const pendingReviews = assignments.reduce((acc, a) => acc + a.pendingReviewCount, 0);
  const pendingStudentWork = assignments.reduce((acc, a) => acc + a.pendingStudentCount, 0);
  const overdueAssignments = assignments.filter(
    (a) => a.computedStatus === "OVERDUE",
  ).length;
  const overdueStudentWork = assignments.reduce((acc, a) => acc + a.overdueStudentCount, 0);

  return {
    stats: {
      assignedModules: modules.length,
      totalAssignments: assignments.length,
      publishedAssignments: assignments.filter((a) => a.publishStatus === "PUBLISHED").length,
      draftAssignments: assignments.filter((a) => a.publishStatus === "DRAFT").length,
      totalSubmissions,
      pendingReviews,
      pendingStudentWork,
      overdueAssignments,
      overdueStudentWork,
    },
    modules,
    assignments,
    recentSubmissions,
  };
}
