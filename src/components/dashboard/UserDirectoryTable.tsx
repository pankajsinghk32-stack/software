"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Trash2, UserCheck, UserX } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { ApiResponse, UserSummary } from "@/types";

const roleBadgeLabels = {
  STUDENT: "Student",
  LECTURER: "Lecturer",
  ADMIN: "Admin",
} as const;

export interface UserDirectoryTableProps {
  initialUsers: UserSummary[];
}

export function UserDirectoryTable({ initialUsers }: UserDirectoryTableProps) {
  const router = useRouter();
  const [users, setUsers] = useState<UserSummary[]>(initialUsers);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const handleToggleStatus = async (user: UserSummary) => {
    setFeedback(null);
    setConfirmDeleteId(null);
    setBusyUserId(user.id);

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !user.isActive }),
      });

      const payload = (await response.json()) as ApiResponse<UserSummary | null>;
      if (!response.ok || !payload.success || !payload.data) {
        setFeedback({
          type: "error",
          message: payload.message || "Unable to update account status.",
        });
        return;
      }

      const updatedUser = payload.data;
      setUsers((prev) =>
        prev.map((item) => (item.id === updatedUser.id ? updatedUser : item)),
      );
      setFeedback({
        type: "success",
        message: `${updatedUser.fullName}'s account has been ${
          updatedUser.isActive ? "activated" : "deactivated"
        }.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "An unexpected error occurred while updating the account.",
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDelete = async (user: UserSummary) => {
    setFeedback(null);
    setBusyUserId(user.id);

    try {
      const response = await fetch(`/api/users/${user.id}`, {
        method: "DELETE",
      });

      const payload = (await response.json()) as ApiResponse<null>;
      if (!response.ok || !payload.success) {
        setFeedback({
          type: "error",
          message: payload.message || "Unable to delete user account.",
        });
        return;
      }

      setUsers((prev) => prev.filter((item) => item.id !== user.id));
      setConfirmDeleteId(null);
      setFeedback({
        type: "success",
        message: `${user.fullName}'s account has been permanently deleted.`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "An unexpected error occurred while deleting the account.",
      });
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={
            feedback.type === "error"
              ? "flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              : "flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
          }
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="py-3 pr-4">Full Name</th>
              <th className="py-3 pr-4">Email</th>
              <th className="py-3 pr-4">Role</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 text-center text-slate-500">
                  No user accounts found.
                </td>
              </tr>
            ) : (
              users.map((user) => {
                const isBusy = busyUserId === user.id;
                const isConfirmingDelete = confirmDeleteId === user.id;
                const isManageable = user.role === "STUDENT" || user.role === "LECTURER";

                return (
                  <tr key={user.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{user.fullName}</td>
                    <td className="py-3 pr-4 text-slate-600">{user.email}</td>
                    <td className="py-3 pr-4">
                      <Badge>{roleBadgeLabels[user.role]}</Badge>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge variant={user.isActive ? "success" : "danger"}>
                        {user.isActive ? "Active" : "Deactivated"}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      {!isManageable ? (
                        <span className="text-xs font-medium text-slate-400">Protected</span>
                      ) : isConfirmingDelete ? (
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            isLoading={isBusy}
                            onClick={() => handleDelete(user)}
                          >
                            Confirm Delete
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            isLoading={isBusy}
                            onClick={() => handleToggleStatus(user)}
                          >
                            {user.isActive ? (
                              <>
                                <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                Activate
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(user.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
