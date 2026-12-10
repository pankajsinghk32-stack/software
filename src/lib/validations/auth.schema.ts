import { z } from "zod";

/**
 * Validation schemas for authentication forms and API payloads.
 * Shared between React Hook Form (client) and Next.js Route Handlers (server).
 */

export const ALL_USER_ROLES = ["STUDENT", "LECTURER", "ADMIN"] as const;

export const ALLOWED_SELF_REGISTRATION_ROLES = ["STUDENT", "LECTURER"] as const;

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "University email is required.")
    .email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long."),
});

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(100, "Full name cannot exceed 100 characters."),
    email: z
      .string()
      .trim()
      .min(1, "University email is required.")
      .email("Please enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long.")
      .max(72, "Password cannot exceed 72 characters."),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your password."),
    // Admin accounts must only be provisioned by an existing Administrator, not via public sign-up.
    role: z.enum(ALLOWED_SELF_REGISTRATION_ROLES, {
      message: "Please select either Student or Lecturer.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const adminCreateUserSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name cannot exceed 100 characters."),
  email: z
    .string()
    .trim()
    .min(1, "University email is required.")
    .email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long.")
    .max(72, "Password cannot exceed 72 characters."),
  role: z.enum(ALL_USER_ROLES, {
    message: "Please select a valid role (Student, Lecturer, or Admin).",
  }),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean({
    message: "Account active status must be a boolean.",
  }),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
