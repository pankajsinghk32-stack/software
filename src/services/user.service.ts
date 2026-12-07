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

function toUserSummary(user: {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  createdAt: Date;
}): UserSummary {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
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
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return {
    success: true,
    status: 201,
    message: "Account created successfully.",
    data: toUserSummary(created),
  };
}

/**
 * Lists all user accounts (excluding password hashes) for administrator governance.
 */
export async function listUsers(): Promise<ServiceResult<UserSummary[]>> {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      createdAt: true,
    },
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
