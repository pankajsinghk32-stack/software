import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/lib/prisma";
import { validateModuleMaterialMetadata } from "@/lib/upload-validation";
import type {
  AdminCreateModuleInput,
  LecturerModuleInput,
} from "@/lib/validations/assignment.schema";
import type { ServiceResult } from "@/services/user.service";
import type {
  AdminModuleSummary,
  EnrolledStudentSummary,
  LecturerModuleSummary,
} from "@/types";

const MODULE_STORAGE_ROOT = path.resolve(process.cwd(), "storage", "modules");

async function saveModuleMaterialFile(
  moduleId: string,
  file: File,
  safeName: string,
): Promise<{
  materialFileName: string;
  materialFilePath: string;
  materialMimeType: string;
  materialFileSize: number;
}> {
  const relPath = `${moduleId}/${Date.now()}_${safeName}`;
  const targetPath = path.resolve(MODULE_STORAGE_ROOT, relPath);
  const relCheck = path.relative(MODULE_STORAGE_ROOT, targetPath);
  if (relCheck.startsWith("..") || path.isAbsolute(relCheck)) {
    throw new Error("Invalid module material file path.");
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

async function removeStoredModuleFile(materialFilePath: string | null) {
  if (!materialFilePath) return;
  const target = path.resolve(MODULE_STORAGE_ROOT, materialFilePath);
  const rel = path.relative(MODULE_STORAGE_ROOT, target);
  if (!rel.startsWith("..") && !path.isAbsolute(rel)) {
    await fs.rm(target, { force: true }).catch(() => {});
  }
}

const LECTURER_MODULE_INCLUDE = {
  _count: {
    select: {
      enrollments: true,
      assignments: true,
    },
  },
  enrollments: {
    include: {
      student: {
        select: { id: true, fullName: true, email: true },
      },
    },
    orderBy: { student: { fullName: "asc" as const } },
  },
  assignments: {
    where: { status: "PUBLISHED" as const },
    select: { id: true },
  },
};

function mapLecturerModule(mod: {
  id: string;
  code: string;
  title: string;
  description: string | null;
  semester: string;
  materialFileName: string | null;
  materialFileSize: number | null;
  createdAt: Date;
  _count: { enrollments: number; assignments: number };
  enrollments: Array<{ student: EnrolledStudentSummary }>;
  assignments: Array<{ id: string }>;
}): LecturerModuleSummary {
  return {
    id: mod.id,
    code: mod.code,
    title: mod.title,
    description: mod.description,
    semester: mod.semester,
    materialFileName: mod.materialFileName,
    materialFileSize: mod.materialFileSize,
    enrolledCount: mod._count.enrollments,
    enrolledStudents: mod.enrollments.map((e) => e.student),
    assignmentCount: mod._count.assignments,
    publishedCount: mod.assignments.length,
    createdAt: mod.createdAt.toISOString(),
  };
}

export async function listLecturerModules(
  lecturerId: string,
): Promise<LecturerModuleSummary[]> {
  const modules = await prisma.module.findMany({
    where: { lecturerId },
    include: LECTURER_MODULE_INCLUDE,
    orderBy: { code: "asc" },
  });

  return modules.map(mapLecturerModule);
}

export async function createLecturerModule(
  lecturerId: string,
  input: LecturerModuleInput,
  materialFile?: File | null,
): Promise<ServiceResult<LecturerModuleSummary | null>> {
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

  const normalizedCode = input.code.trim().toUpperCase();

  const existing = await prisma.module.findUnique({
    where: {
      code_lecturerId: {
        code: normalizedCode,
        lecturerId,
      },
    },
    select: { id: true },
  });

  if (existing) {
    return {
      success: false,
      status: 409,
      message: `Module ${normalizedCode} already exists in your assigned modules.`,
      errors: {
        code: [`Module ${normalizedCode} already exists in your workspace.`],
      },
      data: null,
    };
  }

  const created = await prisma.module.create({
    data: {
      code: normalizedCode,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      semester: input.semester.trim(),
      lecturerId,
    },
    include: LECTURER_MODULE_INCLUDE,
  });

  if (materialFile && validatedSafeName) {
    try {
      const savedFile = await saveModuleMaterialFile(
        created.id,
        materialFile,
        validatedSafeName,
      );
      const updatedWithFile = await prisma.module.update({
        where: { id: created.id },
        data: savedFile,
        include: LECTURER_MODULE_INCLUDE,
      });

      return {
        success: true,
        status: 201,
        message: "Module created and file uploaded to your workspace.",
        data: mapLecturerModule(updatedWithFile),
      };
    } catch (error) {
      await prisma.module.delete({ where: { id: created.id } }).catch(() => {});
      await fs
        .rm(path.join(MODULE_STORAGE_ROOT, created.id), {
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
    message: "Module created and assigned to your workspace.",
    data: mapLecturerModule(created),
  };
}

export async function updateLecturerModule(
  lecturerId: string,
  moduleId: string,
  options: {
    code?: string;
    title?: string;
    description?: string;
    semester?: string;
    materialFile?: File | null;
    removeFile?: boolean;
  },
): Promise<ServiceResult<LecturerModuleSummary | null>> {
  const existing = await prisma.module.findFirst({
    where: { id: moduleId, lecturerId },
    select: {
      id: true,
      code: true,
      materialFilePath: true,
    },
  });

  if (!existing) {
    return {
      success: false,
      status: 404,
      message: "Module not found or you do not have permission to edit it.",
      data: null,
    };
  }

  const normalizedCode = options.code ? options.code.trim().toUpperCase() : undefined;
  if (normalizedCode && normalizedCode !== existing.code) {
    const duplicate = await prisma.module.findUnique({
      where: {
        code_lecturerId: {
          code: normalizedCode,
          lecturerId,
        },
      },
      select: { id: true },
    });

    if (duplicate) {
      return {
        success: false,
        status: 409,
        message: `Module ${normalizedCode} already exists in your assigned modules.`,
        errors: {
          code: [`Module ${normalizedCode} already exists in your workspace.`],
        },
        data: null,
      };
    }
  }

  let savedFileData: {
    materialFileName: string | null;
    materialFilePath: string | null;
    materialMimeType: string | null;
    materialFileSize: number | null;
  } | null = null;

  if (options.materialFile) {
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
    savedFileData = await saveModuleMaterialFile(
      existing.id,
      options.materialFile,
      fileCheck.safeName,
    );
  } else if (options.removeFile) {
    savedFileData = {
      materialFileName: null,
      materialFilePath: null,
      materialMimeType: null,
      materialFileSize: null,
    };
  }

  const updated = await prisma.module.update({
    where: { id: existing.id },
    data: {
      ...(normalizedCode !== undefined ? { code: normalizedCode } : {}),
      ...(options.title !== undefined ? { title: options.title.trim() } : {}),
      ...(options.description !== undefined
        ? { description: options.description.trim() || null }
        : {}),
      ...(options.semester !== undefined ? { semester: options.semester.trim() } : {}),
      ...(savedFileData ?? {}),
    },
    include: LECTURER_MODULE_INCLUDE,
  });

  if (savedFileData && existing.materialFilePath) {
    await removeStoredModuleFile(existing.materialFilePath);
  }

  return {
    success: true,
    status: 200,
    message: options.removeFile
      ? `Attached file removed from ${updated.code}.`
      : savedFileData?.materialFileName
        ? `File "${savedFileData.materialFileName}" uploaded to ${updated.code}.`
        : `Module ${updated.code} updated successfully.`,
    data: mapLecturerModule(updated),
  };
}

export async function deleteLecturerModule(
  lecturerId: string,
  moduleId: string,
): Promise<ServiceResult<null>> {
  const existing = await prisma.module.findFirst({
    where: { id: moduleId, lecturerId },
    select: { id: true },
  });

  if (!existing) {
    return {
      success: false,
      status: 404,
      message: "Module not found or you do not have permission to delete it.",
      data: null,
    };
  }

  await prisma.module.delete({
    where: { id: existing.id },
  });

  await fs
    .rm(path.join(MODULE_STORAGE_ROOT, existing.id), {
      recursive: true,
      force: true,
    })
    .catch(() => {});

  return {
    success: true,
    status: 200,
    message: "Module deleted successfully.",
    data: null,
  };
}

export async function enrollStudentInLecturerModule(
  lecturerId: string,
  moduleId: string,
  studentEmail: string,
): Promise<ServiceResult<{ id: string; fullName: string; email: string } | null>> {
  const targetModule = await prisma.module.findFirst({
    where: { id: moduleId, lecturerId },
    select: { id: true, code: true },
  });

  if (!targetModule) {
    return {
      success: false,
      status: 404,
      message: "Module not found or you do not have access to it.",
      data: null,
    };
  }

  const normalizedEmail = studentEmail.trim().toLowerCase();
  const student = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, fullName: true, email: true, role: true, isActive: true },
  });

  if (!student || student.role !== "STUDENT" || !student.isActive) {
    return {
      success: false,
      status: 404,
      message: "No active student account found with that university email.",
      errors: {
        email: ["No active student account found with that university email."],
      },
      data: null,
    };
  }

  const existing = await prisma.moduleEnrollment.findUnique({
    where: {
      moduleId_studentId: {
        moduleId: targetModule.id,
        studentId: student.id,
      },
    },
    select: { id: true },
  });

  if (existing) {
    return {
      success: false,
      status: 409,
      message: `${student.fullName} is already enrolled in ${targetModule.code}.`,
      data: null,
    };
  }

  await prisma.moduleEnrollment.create({
    data: {
      moduleId: targetModule.id,
      studentId: student.id,
    },
  });

  return {
    success: true,
    status: 201,
    message: `${student.fullName} enrolled in ${targetModule.code}.`,
    data: {
      id: student.id,
      fullName: student.fullName,
      email: student.email,
    },
  };
}

export async function unenrollStudentFromLecturerModule(
  lecturerId: string,
  moduleId: string,
  studentId: string,
): Promise<ServiceResult<null>> {
  const targetModule = await prisma.module.findFirst({
    where: { id: moduleId, lecturerId },
    select: { id: true, code: true },
  });

  if (!targetModule) {
    return {
      success: false,
      status: 404,
      message: "Module not found or you do not have access to it.",
      data: null,
    };
  }

  const deleted = await prisma.moduleEnrollment.deleteMany({
    where: {
      moduleId: targetModule.id,
      studentId,
    },
  });

  if (deleted.count === 0) {
    return {
      success: false,
      status: 404,
      message: "Student enrollment not found in this module.",
      data: null,
    };
  }

  return {
    success: true,
    status: 200,
    message: `Student removed from ${targetModule.code}.`,
    data: null,
  };
}

function mapAdminModule(mod: {
  id: string;
  code: string;
  title: string;
  description: string | null;
  semester: string;
  materialFileName: string | null;
  materialFileSize: number | null;
  lecturerId: string;
  createdAt: Date;
  lecturer: { fullName: string; email: string };
  _count: { enrollments: number; assignments: number };
}): AdminModuleSummary {
  return {
    id: mod.id,
    code: mod.code,
    title: mod.title,
    description: mod.description,
    semester: mod.semester,
    materialFileName: mod.materialFileName,
    materialFileSize: mod.materialFileSize,
    lecturerId: mod.lecturerId,
    lecturerName: mod.lecturer.fullName,
    lecturerEmail: mod.lecturer.email,
    enrolledCount: mod._count.enrollments,
    assignmentCount: mod._count.assignments,
    createdAt: mod.createdAt.toISOString(),
  };
}

export async function listAllModulesForAdmin(): Promise<AdminModuleSummary[]> {
  const modules = await prisma.module.findMany({
    include: {
      lecturer: { select: { fullName: true, email: true } },
      _count: { select: { enrollments: true, assignments: true } },
    },
    orderBy: [{ code: "asc" }, { createdAt: "desc" }],
  });

  return modules.map(mapAdminModule);
}

export async function createModuleAsAdmin(
  input: AdminCreateModuleInput,
  materialFile?: File | null,
): Promise<ServiceResult<AdminModuleSummary | null>> {
  const lecturer = await prisma.user.findUnique({
    where: { id: input.lecturerId },
    select: { id: true, role: true, isActive: true, fullName: true },
  });

  if (!lecturer || lecturer.role !== "LECTURER" || !lecturer.isActive) {
    return {
      success: false,
      status: 400,
      message: "Please select an active lecturer account.",
      errors: { lecturerId: ["Please select an active lecturer account."] },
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

  const normalizedCode = input.code.trim().toUpperCase();
  const existing = await prisma.module.findUnique({
    where: {
      code_lecturerId: {
        code: normalizedCode,
        lecturerId: lecturer.id,
      },
    },
    select: { id: true },
  });

  if (existing) {
    return {
      success: false,
      status: 409,
      message: `Module ${normalizedCode} is already assigned to ${lecturer.fullName}.`,
      errors: {
        code: [`Module ${normalizedCode} is already assigned to this lecturer.`],
      },
      data: null,
    };
  }

  const created = await prisma.module.create({
    data: {
      code: normalizedCode,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      semester: input.semester.trim(),
      lecturerId: lecturer.id,
    },
    include: {
      lecturer: { select: { fullName: true, email: true } },
      _count: { select: { enrollments: true, assignments: true } },
    },
  });

  if (materialFile && validatedSafeName) {
    try {
      const savedFile = await saveModuleMaterialFile(
        created.id,
        materialFile,
        validatedSafeName,
      );
      const updatedWithFile = await prisma.module.update({
        where: { id: created.id },
        data: savedFile,
        include: {
          lecturer: { select: { fullName: true, email: true } },
          _count: { select: { enrollments: true, assignments: true } },
        },
      });
      return {
        success: true,
        status: 201,
        message: `Module ${updatedWithFile.code} created and assigned to ${lecturer.fullName}.`,
        data: mapAdminModule(updatedWithFile),
      };
    } catch (error) {
      await prisma.module.delete({ where: { id: created.id } }).catch(() => {});
      await fs
        .rm(path.join(MODULE_STORAGE_ROOT, created.id), {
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
    message: `Module ${created.code} created and assigned to ${lecturer.fullName}.`,
    data: mapAdminModule(created),
  };
}

export async function updateModuleAsAdmin(
  moduleId: string,
  options: {
    lecturerId?: string;
    materialFile?: File | null;
    removeFile?: boolean;
  },
): Promise<ServiceResult<AdminModuleSummary | null>> {
  const existingModule = await prisma.module.findUnique({
    where: { id: moduleId },
    select: {
      id: true,
      code: true,
      lecturerId: true,
      materialFilePath: true,
    },
  });

  if (!existingModule) {
    return {
      success: false,
      status: 404,
      message: "Module not found.",
      data: null,
    };
  }

  let nextLecturerId = existingModule.lecturerId;
  let assignedLecturerName: string | null = null;

  if (options.lecturerId) {
    const lecturer = await prisma.user.findUnique({
      where: { id: options.lecturerId },
      select: { id: true, role: true, isActive: true, fullName: true },
    });

    if (!lecturer || lecturer.role !== "LECTURER" || !lecturer.isActive) {
      return {
        success: false,
        status: 400,
        message: "Please select an active lecturer account.",
        data: null,
      };
    }

    if (existingModule.lecturerId !== lecturer.id) {
      const duplicate = await prisma.module.findUnique({
        where: {
          code_lecturerId: {
            code: existingModule.code,
            lecturerId: lecturer.id,
          },
        },
        select: { id: true },
      });

      if (duplicate) {
        return {
          success: false,
          status: 409,
          message: `Module ${existingModule.code} is already assigned to ${lecturer.fullName}.`,
          data: null,
        };
      }
    }

    nextLecturerId = lecturer.id;
    assignedLecturerName = lecturer.fullName;
  }

  let savedFileData: {
    materialFileName: string | null;
    materialFilePath: string | null;
    materialMimeType: string | null;
    materialFileSize: number | null;
  } | null = null;

  if (options.materialFile) {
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
    savedFileData = await saveModuleMaterialFile(
      existingModule.id,
      options.materialFile,
      fileCheck.safeName,
    );
  } else if (options.removeFile) {
    savedFileData = {
      materialFileName: null,
      materialFilePath: null,
      materialMimeType: null,
      materialFileSize: null,
    };
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (options.lecturerId && nextLecturerId !== existingModule.lecturerId) {
      await tx.assignment.updateMany({
        where: { moduleId: existingModule.id },
        data: { lecturerId: nextLecturerId },
      });
    }

    return tx.module.update({
      where: { id: existingModule.id },
      data: {
        ...(options.lecturerId ? { lecturerId: nextLecturerId } : {}),
        ...(savedFileData ?? {}),
      },
      include: {
        lecturer: { select: { fullName: true, email: true } },
        _count: { select: { enrollments: true, assignments: true } },
      },
    });
  });

  if (savedFileData && existingModule.materialFilePath) {
    await removeStoredModuleFile(existingModule.materialFilePath);
  }

  return {
    success: true,
    status: 200,
    message: options.removeFile
      ? `Attached file removed from ${updated.code}.`
      : savedFileData?.materialFileName
        ? `File "${savedFileData.materialFileName}" uploaded to ${updated.code}.`
        : `Module ${updated.code} assigned to ${assignedLecturerName ?? updated.lecturer.fullName}.`,
    data: mapAdminModule(updated),
  };
}

export async function reassignModuleLecturer(
  moduleId: string,
  lecturerId: string,
): Promise<ServiceResult<AdminModuleSummary | null>> {
  return updateModuleAsAdmin(moduleId, { lecturerId });
}

export async function getModuleMaterialFile(
  moduleId: string,
  options?: { lecturerId?: string },
): Promise<
  | { ok: true; fileName: string; mimeType: string; buffer: Buffer }
  | { ok: false; status: number; message: string }
> {
  const mod = await prisma.module.findFirst({
    where: {
      id: moduleId,
      ...(options?.lecturerId ? { lecturerId: options.lecturerId } : {}),
    },
    select: {
      materialFileName: true,
      materialFilePath: true,
      materialMimeType: true,
    },
  });

  if (!mod || !mod.materialFilePath || !mod.materialFileName) {
    return {
      ok: false,
      status: 404,
      message: "Module material file not found.",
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

export async function deleteModuleAsAdmin(
  moduleId: string,
): Promise<ServiceResult<null>> {
  const existing = await prisma.module.findUnique({
    where: { id: moduleId },
    select: { id: true },
  });

  if (!existing) {
    return {
      success: false,
      status: 404,
      message: "Module not found.",
      data: null,
    };
  }

  await prisma.module.delete({
    where: { id: moduleId },
  });

  await fs
    .rm(path.join(MODULE_STORAGE_ROOT, existing.id), {
      recursive: true,
      force: true,
    })
    .catch(() => {});

  return {
    success: true,
    status: 200,
    message: "Module deleted successfully.",
    data: null,
  };
}
