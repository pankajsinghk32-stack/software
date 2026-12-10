"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  Download,
  FileUp,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  ALLOWED_MODULE_MATERIAL_EXTENSIONS,
  formatFileBytes,
  validateClientMaterialFile,
} from "@/lib/upload-validation";
import {
  adminCreateModuleSchema,
  type AdminCreateModuleInput,
} from "@/lib/validations/assignment.schema";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import type { AdminModuleSummary, ApiResponse, UserSummary } from "@/types";

export interface AdminModuleManagerProps {
  initialModules: AdminModuleSummary[];
  lecturers: UserSummary[];
}

export function AdminModuleManager({
  initialModules,
  lecturers,
}: AdminModuleManagerProps) {
  const router = useRouter();
  const [fileInputKey, setFileInputKey] = useState(0);
  const [modules, setModules] = useState<AdminModuleSummary[]>(initialModules);
  const [showForm, setShowForm] = useState(initialModules.length === 0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [busyModuleId, setBusyModuleId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<AdminCreateModuleInput>({
    resolver: zodResolver(adminCreateModuleSchema),
    defaultValues: {
      code: "",
      title: "",
      description: "",
      semester: "2026-S1",
      lecturerId: lecturers[0]?.id ?? "",
    },
  });

  const onCreateModule = async (values: AdminCreateModuleInput) => {
    setBanner(null);

    if (selectedFile) {
      const fileErr = validateClientMaterialFile(selectedFile);
      if (fileErr) {
        setBanner({ type: "error", message: fileErr });
        return;
      }
    }

    try {
      const formData = new FormData();
      formData.append("code", values.code);
      formData.append("title", values.title);
      formData.append("semester", values.semester);
      formData.append("lecturerId", values.lecturerId);
      if (values.description) {
        formData.append("description", values.description);
      }
      if (selectedFile) {
        formData.append("file", selectedFile);
      }

      const response = await fetch("/api/admin/modules", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as ApiResponse<AdminModuleSummary | null>;
      if (!response.ok || !payload.success || !payload.data) {
        if (payload.errors) {
          for (const [field, messages] of Object.entries(payload.errors)) {
            if (field !== "file" && messages.length > 0) {
              setError(field as keyof AdminCreateModuleInput, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        setBanner({
          type: "error",
          message: payload.message || "Unable to create and assign module.",
        });
        return;
      }

      setModules((prev) => [...prev, payload.data!]);
      reset({
        code: "",
        title: "",
        description: "",
        semester: "2026-S1",
        lecturerId: lecturers[0]?.id ?? "",
      });
      setSelectedFile(null);
      setFileInputKey((k) => k + 1);
      setShowForm(false);
      setBanner({
        type: "success",
        message: payload.message,
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        message: "An unexpected error occurred while assigning the module.",
      });
    }
  };

  const handleReassign = async (moduleId: string, newLecturerId: string) => {
    setBanner(null);
    setConfirmDeleteId(null);
    setBusyModuleId(moduleId);

    try {
      const response = await fetch(`/api/admin/modules/${moduleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lecturerId: newLecturerId }),
      });

      const payload = (await response.json()) as ApiResponse<AdminModuleSummary | null>;
      if (!response.ok || !payload.success || !payload.data) {
        setBanner({
          type: "error",
          message: payload.message || "Unable to reassign lecturer.",
        });
        return;
      }

      setModules((prev) =>
        prev.map((m) => (m.id === moduleId ? payload.data! : m)),
      );
      setBanner({
        type: "success",
        message: payload.message,
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        message: "An unexpected error occurred while reassigning the module.",
      });
    } finally {
      setBusyModuleId(null);
    }
  };

  const handleUploadRowFile = async (moduleId: string, file: File | null) => {
    if (!file) return;
    setBanner(null);

    const fileErr = validateClientMaterialFile(file);
    if (fileErr) {
      setBanner({ type: "error", message: fileErr });
      return;
    }

    setBusyModuleId(moduleId);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`/api/admin/modules/${moduleId}`, {
        method: "PATCH",
        body: formData,
      });

      const payload = (await response.json()) as ApiResponse<AdminModuleSummary | null>;
      if (!response.ok || !payload.success || !payload.data) {
        setBanner({
          type: "error",
          message: payload.message || "Unable to upload module file.",
        });
        return;
      }

      setModules((prev) =>
        prev.map((m) => (m.id === moduleId ? payload.data! : m)),
      );
      setBanner({
        type: "success",
        message: payload.message,
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        message: "An unexpected error occurred while uploading the file.",
      });
    } finally {
      setBusyModuleId(null);
    }
  };

  const handleRemoveRowFile = async (moduleId: string, moduleCode: string) => {
    setBanner(null);
    setBusyModuleId(moduleId);
    try {
      const formData = new FormData();
      formData.append("removeFile", "true");

      const response = await fetch(`/api/admin/modules/${moduleId}`, {
        method: "PATCH",
        body: formData,
      });

      const payload = (await response.json()) as ApiResponse<AdminModuleSummary | null>;
      if (!response.ok || !payload.success || !payload.data) {
        setBanner({
          type: "error",
          message: payload.message || "Unable to remove module file.",
        });
        return;
      }

      setModules((prev) =>
        prev.map((m) => (m.id === moduleId ? payload.data! : m)),
      );
      setBanner({
        type: "success",
        message: `Removed attached file from ${moduleCode}.`,
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        message: "An unexpected error occurred while removing the file.",
      });
    } finally {
      setBusyModuleId(null);
    }
  };

  const handleDelete = async (mod: AdminModuleSummary) => {
    setBanner(null);
    setBusyModuleId(mod.id);

    try {
      const response = await fetch(`/api/admin/modules/${mod.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as ApiResponse<null>;
      if (!response.ok || !payload.success) {
        setBanner({
          type: "error",
          message: payload.message || "Unable to delete module.",
        });
        return;
      }

      setModules((prev) => prev.filter((m) => m.id !== mod.id));
      setConfirmDeleteId(null);
      setBanner({
        type: "success",
        message: `Module ${mod.code} deleted.`,
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        message: "An unexpected error occurred while deleting the module.",
      });
    } finally {
      setBusyModuleId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          Modules and uploaded files assigned here appear in the selected lecturer&apos;s workspace.
        </p>
        <Button
          type="button"
          variant={showForm ? "outline" : "primary"}
          size="sm"
          onClick={() => setShowForm((prev) => !prev)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showForm ? "Close Form" : "Create & Assign Module"}
        </Button>
      </div>

      {banner && (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          className={
            banner.type === "error"
              ? "flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              : "flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900"
          }
        >
          {banner.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          )}
          <span>{banner.message}</span>
        </div>
      )}

      {showForm && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
          {lecturers.length === 0 ? (
            <p className="text-sm text-amber-800">
              No active lecturer accounts exist yet. Register or activate a lecturer account before assigning modules.
            </p>
          ) : (
            <form onSubmit={handleSubmit(onCreateModule)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Module Code"
                  placeholder="e.g. SE-301"
                  error={errors.code?.message}
                  {...register("code")}
                />
                <Input
                  label="Module Title"
                  placeholder="e.g. Software Engineering"
                  error={errors.title?.message}
                  {...register("title")}
                />
                <Input
                  label="Semester"
                  placeholder="e.g. 2026-S1"
                  error={errors.semester?.message}
                  {...register("semester")}
                />
                <div className="space-y-1.5">
                  <label
                    htmlFor="admin-module-lecturer"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Assign to Lecturer
                  </label>
                  <select
                    id="admin-module-lecturer"
                    aria-invalid={Boolean(errors.lecturerId)}
                    className={cn(
                      "block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900",
                      "transition-colors focus:outline-none focus:ring-2",
                      errors.lecturerId
                        ? "border-rose-500 focus:border-rose-500 focus:ring-rose-200"
                        : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-100",
                    )}
                    {...register("lecturerId")}
                  >
                    {lecturers.map((lec) => (
                      <option key={lec.id} value={lec.id}>
                        {lec.fullName} ({lec.email})
                      </option>
                    ))}
                  </select>
                  {errors.lecturerId && (
                    <p className="text-xs font-medium text-rose-600" role="alert">
                      {errors.lecturerId.message}
                    </p>
                  )}
                </div>
              </div>

              <Input
                label="Description (Optional)"
                placeholder="Brief module overview"
                error={errors.description?.message}
                {...register("description")}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="admin-module-file"
                  className="block text-sm font-medium text-slate-700"
                >
                  Upload Module File (Optional — PPT, Word, PDF, Image, etc.)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    key={fileInputKey}
                    id="admin-module-file"
                    type="file"
                    accept={ALLOWED_MODULE_MATERIAL_EXTENSIONS.join(",")}
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                    className="block w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setFileInputKey((k) => k + 1);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear ({selectedFile.name})
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Supported: PPT/PPTX, Word (DOC/DOCX), PDF, Excel, Images (PNG/JPG/WEBP/GIF), ZIP, TXT · Max 20 MB.
                </p>
              </div>

              <Button type="submit" size="sm" isLoading={isSubmitting}>
                Assign Module
              </Button>
            </form>
          )}
        </div>
      )}

      {modules.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
          No modules have been created or assigned yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-3 pr-4">Module</th>
                <th className="py-3 pr-4">Semester</th>
                <th className="py-3 pr-4">Assigned Lecturer</th>
                <th className="py-3 pr-4">Module File</th>
                <th className="py-3 pr-4">Assignments</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {modules.map((mod) => {
                const isBusy = busyModuleId === mod.id;
                const isConfirming = confirmDeleteId === mod.id;

                return (
                  <tr key={mod.id}>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2">
                        <Badge variant="info">{mod.code}</Badge>
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                          <BookMarked className="h-3.5 w-3.5 text-indigo-700" aria-hidden="true" />
                          {mod.title}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{mod.semester}</td>
                    <td className="py-3 pr-4">
                      {lecturers.length > 0 ? (
                        <select
                          aria-label={`Assigned lecturer for ${mod.code}`}
                          value={mod.lecturerId}
                          disabled={isBusy}
                          onChange={(e) => handleReassign(mod.id, e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                        >
                          {lecturers.map((lec) => (
                            <option key={lec.id} value={lec.id}>
                              {lec.fullName} ({lec.email})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs text-slate-700">
                          {mod.lecturerName} ({mod.lecturerEmail})
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap items-center gap-2">
                        {mod.materialFileName && (
                          <a
                            href={`/api/admin/modules/${mod.id}/material`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Download className="h-3 w-3" aria-hidden="true" />
                            <span className="max-w-[140px] truncate">{mod.materialFileName}</span>
                            {mod.materialFileSize ? (
                              <span className="text-slate-400">
                                ({formatFileBytes(mod.materialFileSize)})
                              </span>
                            ) : null}
                          </a>
                        )}
                        <label
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100",
                            isBusy && "pointer-events-none opacity-50",
                          )}
                        >
                          <FileUp className="h-3 w-3" aria-hidden="true" />
                          <span>{mod.materialFileName ? "Replace" : "Upload File"}</span>
                          <input
                            type="file"
                            className="sr-only"
                            accept={ALLOWED_MODULE_MATERIAL_EXTENSIONS.join(",")}
                            disabled={isBusy}
                            onChange={(e) => {
                              const picked = e.target.files?.[0] ?? null;
                              e.target.value = "";
                              void handleUploadRowFile(mod.id, picked);
                            }}
                          />
                        </label>
                        {mod.materialFileName && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleRemoveRowFile(mod.id, mod.code)}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            <X className="h-3 w-3" aria-hidden="true" />
                            Remove
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{mod.assignmentCount}</td>
                    <td className="py-3 text-right">
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-2">
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            isLoading={isBusy}
                            onClick={() => handleDelete(mod)}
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
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(mod.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
