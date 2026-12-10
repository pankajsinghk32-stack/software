import { describe, expect, it } from "vitest";
import { getDashboardRoute, isSafeRoleCallbackUrl } from "../src/lib/auth-routes";
import {
  adminCreateUserSchema,
  loginSchema,
  registerSchema,
  updateUserStatusSchema,
} from "../src/lib/validations/auth.schema";

describe("Authentication validation schemas", () => {
  it("validates valid login credentials", () => {
    const parsed = loginSchema.safeParse({
      email: "  student@university.edu ",
      password: "Password123",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("student@university.edu");
    }
  });

  it("rejects invalid email and short password on login", () => {
    const parsed = loginSchema.safeParse({
      email: "not-an-email",
      password: "short",
    });
    expect(parsed.success).toBe(false);
  });

  it("allows STUDENT and LECTURER self-registration and rejects ADMIN", () => {
    const student = registerSchema.safeParse({
      fullName: "Alex Johnson",
      email: "alex@university.edu",
      password: "Password123",
      confirmPassword: "Password123",
      role: "STUDENT",
    });
    expect(student.success).toBe(true);

    const adminAttempt = registerSchema.safeParse({
      fullName: "Rogue Admin",
      email: "rogue@university.edu",
      password: "Password123",
      confirmPassword: "Password123",
      role: "ADMIN",
    });
    expect(adminAttempt.success).toBe(false);
  });

  it("rejects mismatched confirmation password on registration", () => {
    const parsed = registerSchema.safeParse({
      fullName: "Alex Johnson",
      email: "alex@university.edu",
      password: "Password123",
      confirmPassword: "DifferentPassword",
      role: "STUDENT",
    });
    expect(parsed.success).toBe(false);
  });

  it("allows ADMIN role in adminCreateUserSchema", () => {
    const parsed = adminCreateUserSchema.safeParse({
      fullName: "System Admin",
      email: "sysadmin@university.edu",
      password: "Password123",
      role: "ADMIN",
    });
    expect(parsed.success).toBe(true);
  });

  it("validates boolean isActive in updateUserStatusSchema", () => {
    expect(updateUserStatusSchema.safeParse({ isActive: false }).success).toBe(true);
    expect(updateUserStatusSchema.safeParse({ isActive: true }).success).toBe(true);
    expect(updateUserStatusSchema.safeParse({ isActive: "false" }).success).toBe(false);
  });
});

describe("Role dashboard routing helpers", () => {
  it("maps each role to its dedicated dashboard path", () => {
    expect(getDashboardRoute("STUDENT")).toBe("/student");
    expect(getDashboardRoute("LECTURER")).toBe("/lecturer");
    expect(getDashboardRoute("ADMIN")).toBe("/admin");
  });

  it("validates safe role-matching callback URLs and blocks open/cross-role redirects", () => {
    expect(isSafeRoleCallbackUrl("/student", "STUDENT")).toBe(true);
    expect(isSafeRoleCallbackUrl("/student/profile", "STUDENT")).toBe(true);
    expect(isSafeRoleCallbackUrl("/admin", "STUDENT")).toBe(false);
    expect(isSafeRoleCallbackUrl("//evil.com", "STUDENT")).toBe(false);
    expect(isSafeRoleCallbackUrl("https://evil.com/student", "STUDENT")).toBe(false);
  });
});
