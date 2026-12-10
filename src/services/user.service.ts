import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import type { UserRole, UserSummary } from "@/types";
import type {
  AdminCreateUserInput,
  RegisterInput,
} from "@/lib/validations/auth.schema";

const BCRYPT_SALT_ROUNDS = 12;

export interface ServiceResult<T> {
  success: boolean;
  status: number;
  message: string;
  data?: T;
  errors?: Record<string, string[]>;
}

const USER_SUMMARY_SELECT = {
  id: true,
  fullName: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
} as const;

function toUserSummary(user: {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
}): UserSummary {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt.toISOString(),
  };
}

/**
 * Shared internal helper to persist a new user account with normalized email and hashed password.
 */
async function persistUserAccount(input: {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
}): Promise<ServiceResult<UserSummary>> {
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existing) {
    return {
      success: false,
      status: 409,
      message: "An account with this university email already exists.",
      errors: {
        email: ["An account with this university email already exists."],
      },
    };
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
  const trimmedName = input.fullName.trim();

  const created = await prisma.user.create({
    data: {
      fullName: trimmedName,
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      role: input.role,
    },
    select: USER_SUMMARY_SELECT,
  });

  return {
    success: true,
    status: 201,
    message: "Account created successfully.",
    data: toUserSummary(created),
  };
}

/**
 * Shared guard ensuring only Student and Lecturer accounts can be deactivated or deleted.
 */
async function findManageableNonAdminUser(
  targetUserId: string,
  actorUserId: string,
  actionVerb: "deactivated" | "deleted",
): Promise<
  | { ok: true; user: { id: string; role: UserRole; isActive: boolean } }
  | { ok: false; result: ServiceResult<null> }
> {
  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, role: true, isActive: true },
  });

  if (!target) {
    return {
      ok: false,
      result: {
        success: false,
        status: 404,
        message: "User account not found.",
        data: null,
      },
    };
  }

  if (target.id === actorUserId || target.role === "ADMIN") {
    return {
      ok: false,
      result: {
        success: false,
        status: 403,
        message: `Administrator accounts cannot be ${actionVerb}.`,
        data: null,
      },
    };
  }

  return { ok: true, user: target };
}

/**
 * Lists all user accounts (excluding password hashes) for administrator governance.
 */
export async function listUsers(): Promise<ServiceResult<UserSummary[]>> {
  const users = await prisma.user.findMany({
    select: USER_SUMMARY_SELECT,
    orderBy: { createdAt: "desc" },
  });

  return {
    success: true,
    status: 200,
    message: "Users retrieved successfully.",
    data: users.map(toUserSummary),
  };
}

/**
 * Public self-registration for Student (and Lecturer) accounts.
 * Strictly blocks ADMIN self-registration at the service layer.
 */
export async function registerPublicUser(
  input: Omit<RegisterInput, "confirmPassword">,
): Promise<ServiceResult<UserSummary>> {
  if (input.role !== "STUDENT" && input.role !== "LECTURER") {
    return {
      success: false,
      status: 403,
      message: "Administrator accounts cannot be created via public registration.",
    };
  }

  return persistUserAccount({
    fullName: input.fullName,
    email: input.email,
    password: input.password,
    role: input.role,
  });
}

/**
 * Administrator-initiated user creation (supports STUDENT, LECTURER, and ADMIN).
 */
export async function createUser(
  input: AdminCreateUserInput,
): Promise<ServiceResult<UserSummary>> {
  return persistUserAccount(input);
}

/**
 * Activates or deactivates a Student or Lecturer account.
 */
export async function setUserActiveStatus(
  targetUserId: string,
  isActive: boolean,
  actorUserId: string,
): Promise<ServiceResult<UserSummary | null>> {
  const check = await findManageableNonAdminUser(
    targetUserId,
    actorUserId,
    "deactivated",
  );
  if (!check.ok) {
    return check.result;
  }

  const updated = await prisma.user.update({
    where: { id: targetUserId },
    data: { isActive },
    select: USER_SUMMARY_SELECT,
  });

  return {
    success: true,
    status: 200,
    message: isActive
      ? "Account activated successfully."
      : "Account deactivated successfully.",
    data: toUserSummary(updated),
  };
}

/**
 * Permanently deletes a Student or Lecturer account.
 */
export async function deleteUser(
  targetUserId: string,
  actorUserId: string,
): Promise<ServiceResult<null>> {
  const check = await findManageableNonAdminUser(
    targetUserId,
    actorUserId,
    "deleted",
  );
  if (!check.ok) {
    return check.result;
  }

  await prisma.user.delete({
    where: { id: targetUserId },
  });

  return {
    success: true,
    status: 200,
    message: "User account deleted successfully.",
    data: null,
  };
}
