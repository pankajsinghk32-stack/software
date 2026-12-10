"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  BookMarked,
  CheckCircle2,
  Download,
  FileUp,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  ALLOWED_MODULE_MATERIAL_EXTENSIONS,
  formatFileBytes,
  validateClientMaterialFile,
} from "@/lib/upload-validation";
import {
  lecturerModuleSchema,
  type LecturerModuleInput,
} from "@/lib/validations/assignment.schema";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils";
import type {
  ApiResponse,
  EnrolledStudentSummary,
  LecturerModuleSummary,
} from "@/types";

export interface ModuleManagerProps {
  initialModules: LecturerModuleSummary[];
}

export function ModuleManager({ initialModules }: ModuleManagerProps) {
  const router = useRouter();
  const [modules, setModules] = useState<LecturerModuleSummary[]>(initialModules);
  const [showCreateForm, setShowCreateForm] = useState(initialModules.length === 0);
  const [createFileKey, setCreateFileKey] = useState(0);
  const [createFile, setCreateFile] = useState<File | null>(null);

  const [enrollingModuleId, setEnrollingModuleId] = useState<string | null>(null);
  const [studentEmailInput, setStudentEmailInput] = useState<string>("");
  const [enrollBusy, setEnrollBusy] = useState(false);

  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<{
    code: string;
    title: string;
    semester: string;
    description: string;
  }>({ code: "", title: "", semester: "", description: "" });
  const [editFile, setEditFile] = useState<File | null>(null);
  const [editFileKey, setEditFileKey] = useState(0);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyModuleId, setBusyModuleId] = useState<string | null>(null);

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
  } = useForm<LecturerModuleInput>({
    resolver: zodResolver(lecturerModuleSchema),
    defaultValues: {
      code: "",
      title: "",
      description: "",
      semester: "2026-S1",
    },
  });

  const onCreateModule = async (values: LecturerModuleInput) => {
    setBanner(null);

    if (createFile) {
      const fileErr = validateClientMaterialFile(createFile);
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
      if (values.description) {
        formData.append("description", values.description);
      }
      if (createFile) {
        formData.append("file", createFile);
      }

      const response = await fetch("/api/lecturer/modules", {
        method: "POST",
        body: formData,
      });
      const payload = (await response.json()) as ApiResponse<LecturerModuleSummary | null>;

      if (!response.ok || !payload.success || !payload.data) {
        if (payload.errors) {
          for (const [field, messages] of Object.entries(payload.errors)) {
            if (field !== "file" && messages.length > 0) {
              setError(field as keyof LecturerModuleInput, {
                type: "server",
                message: messages[0],
              });
            }
          }
        }
        setBanner({
          type: "error",
          message: payload.message || "Unable to create module.",
        });
        return;
      }

      setModules((prev) => [...prev, payload.data!]);
      reset();
      setCreateFile(null);
      setCreateFileKey((k) => k + 1);
      setShowCreateForm(false);
      setBanner({
        type: "success",
        message: `${payload.data.code} — ${payload.data.title} added to your modules.`,
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        message: "An unexpected error occurred while creating the module.",
      });
    }
  };

  const openEditForm = (mod: LecturerModuleSummary) => {
    setBanner(null);
    setConfirmDeleteId(null);
    setEnrollingModuleId(null);

    if (editingModuleId === mod.id) {
      setEditingModuleId(null);
      return;
    }

    setEditingModuleId(mod.id);
    setEditValues({
      code: mod.code,
      title: mod.title,
      semester: mod.semester,
      description: mod.description ?? "",
    });
    setEditFile(null);
    setEditFileKey((k) => k + 1);
  };

  const handleSaveEdit = async (moduleId: string) => {
    setBanner(null);

    const parsed = lecturerModuleSchema.safeParse(editValues);
    if (!parsed.success) {
      setBanner({
        type: "error",
        message: parsed.error.issues[0]?.message || "Please check module details.",
      });
      return;
    }

    if (editFile) {
      const fileErr = validateClientMaterialFile(editFile);
      if (fileErr) {
        setBanner({ type: "error", message: fileErr });
        return;
      }
    }

    setBusyModuleId(moduleId);
    try {
      const formData = new FormData();
      formData.append("code", parsed.data.code);
      formData.append("title", parsed.data.title);
      formData.append("semester", parsed.data.semester);
      formData.append("description", parsed.data.description ?? "");
      if (editFile) {
        formData.append("file", editFile);
      }

      const response = await fetch(`/api/lecturer/modules/${moduleId}`, {
        method: "PATCH",
        body: formData,
      });

      const payload = (await response.json()) as ApiResponse<LecturerModuleSummary | null>;
      if (!response.ok || !payload.success || !payload.data) {
        setBanner({
          type: "error",
          message: payload.message || "Unable to update module.",
        });
        return;
      }

      setModules((prev) =>
        prev.map((m) => (m.id === moduleId ? payload.data! : m)),
      );
      setEditingModuleId(null);
      setEditFile(null);
      setBanner({
        type: "success",
        message: payload.message,
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        message: "An unexpected error occurred while updating the module.",
      });
    } finally {
      setBusyModuleId(null);
    }
  };

  const handleQuickFileUpload = async (moduleId: string, file: File | null) => {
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

      const response = await fetch(`/api/lecturer/modules/${moduleId}`, {
        method: "PATCH",
        body: formData,
      });

      const payload = (await response.json()) as ApiResponse<LecturerModuleSummary | null>;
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

  const handleRemoveModuleFile = async (mod: LecturerModuleSummary) => {
    setBanner(null);
    setBusyModuleId(mod.id);
    try {
      const formData = new FormData();
      formData.append("removeFile", "true");

      const response = await fetch(`/api/lecturer/modules/${mod.id}`, {
        method: "PATCH",
        body: formData,
      });

      const payload = (await response.json()) as ApiResponse<LecturerModuleSummary | null>;
      if (!response.ok || !payload.success || !payload.data) {
        setBanner({
          type: "error",
          message: payload.message || "Unable to remove module file.",
        });
        return;
      }

      setModules((prev) =>
        prev.map((m) => (m.id === mod.id ? payload.data! : m)),
      );
      setBanner({
        type: "success",
        message: `Removed attached file from ${mod.code}.`,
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

  const handleDeleteModule = async (mod: LecturerModuleSummary) => {
    setBanner(null);
    setBusyModuleId(mod.id);

    try {
      const response = await fetch(`/api/lecturer/modules/${mod.id}`, {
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
      setEditingModuleId(null);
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

  const handleEnrollStudent = async (moduleId: string) => {
    setBanner(null);
    if (!studentEmailInput.trim()) {
      setBanner({ type: "error", message: "Please enter a student email address." });
      return;
    }

    setEnrollBusy(true);
    try {
      const response = await fetch(`/api/lecturer/modules/${moduleId}/enroll`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: studentEmailInput.trim() }),
      });
      const payload = (await response.json()) as ApiResponse<EnrolledStudentSummary | null>;

      if (!response.ok || !payload.success || !payload.data) {
        setBanner({
          type: "error",
          message: payload.message || "Unable to enroll student.",
        });
        return;
      }

      const enrolledStudent = payload.data;
      setModules((prev) =>
        prev.map((m) => {
          if (m.id !== moduleId) return m;
          const alreadyListed = m.enrolledStudents.some(
            (s) => s.id === enrolledStudent.id,
          );
          const nextStudents = alreadyListed
            ? m.enrolledStudents
            : [...m.enrolledStudents, enrolledStudent];
          return {
            ...m,
            enrolledStudents: nextStudents,
            enrolledCount: nextStudents.length,
          };
        }),
      );
      setStudentEmailInput("");
      setBanner({
        type: "success",
        message: payload.message,
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        message: "An unexpected error occurred while enrolling the student.",
      });
    } finally {
      setEnrollBusy(false);
    }
  };

  const handleUnenrollStudent = async (
    moduleId: string,
    student: EnrolledStudentSummary,
  ) => {
    setBanner(null);
    setEnrollBusy(true);
    try {
      const response = await fetch(
        `/api/lecturer/modules/${moduleId}/enroll?studentId=${encodeURIComponent(student.id)}`,
        { method: "DELETE" },
      );
      const payload = (await response.json()) as ApiResponse<null>;

      if (!response.ok || !payload.success) {
        setBanner({
          type: "error",
          message: payload.message || "Unable to remove student from module.",
        });
        return;
      }

      setModules((prev) =>
        prev.map((m) => {
          if (m.id !== moduleId) return m;
          const nextStudents = m.enrolledStudents.filter(
            (s) => s.id !== student.id,
          );
          return {
            ...m,
            enrolledStudents: nextStudents,
            enrolledCount: nextStudents.length,
          };
        }),
      );
      setBanner({
        type: "success",
        message: payload.message || `Removed ${student.fullName} from module.`,
      });
      router.refresh();
    } catch {
      setBanner({
        type: "error",
        message: "An unexpected error occurred while removing the student.",
      });
    } finally {
      setEnrollBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Manage your modules, upload lecture materials, edit module details, and enroll students.
        </p>
        <Button
          type="button"
          variant={showCreateForm ? "outline" : "primary"}
          size="sm"
          onClick={() => setShowCreateForm((prev) => !prev)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          {showCreateForm ? "Close Form" : "Add Assigned Module"}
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

      {showCreateForm && (
        <Card>
          <CardHeader>
            <CardTitle>Add Module to Your Teaching Load</CardTitle>
            <CardDescription>
              Create a module in your workspace and optionally upload lecture slides, documents, or images.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onCreateModule)} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-3">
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
              </div>

              <Input
                label="Description (Optional)"
                placeholder="Brief module overview"
                error={errors.description?.message}
                {...register("description")}
              />

              <div className="space-y-1.5">
                <label
                  htmlFor="lecturer-module-file"
                  className="block text-sm font-medium text-slate-700"
                >
                  Upload Module File (Optional — PPT, Word, PDF, Image, etc.)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    key={createFileKey}
                    id="lecturer-module-file"
                    type="file"
                    accept={ALLOWED_MODULE_MATERIAL_EXTENSIONS.join(",")}
                    onChange={(e) => setCreateFile(e.target.files?.[0] ?? null)}
                    className="block w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
                  />
                  {createFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setCreateFile(null);
                        setCreateFileKey((k) => k + 1);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear ({createFile.name})
                    </button>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Supported: PPT/PPTX, Word, PDF, Excel, Images, ZIP, TXT · Max 20 MB.
                </p>
              </div>

              <Button type="submit" size="sm" isLoading={isSubmitting}>
                Save Module
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {modules.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-slate-500">
            No modules are currently assigned to your account. Use &ldquo;Add Assigned Module&rdquo; above to get started.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {modules.map((mod) => {
            const isEnrolling = enrollingModuleId === mod.id;
            const isEditing = editingModuleId === mod.id;
            const isConfirmingDelete = confirmDeleteId === mod.id;
            const isBusy = busyModuleId === mod.id;

            return (
              <Card key={mod.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="info">{mod.code}</Badge>
                    <Badge>{mod.semester}</Badge>
                  </div>
                  <CardTitle className="mt-3 flex items-center gap-2">
                    <BookMarked className="h-4 w-4 text-indigo-700" aria-hidden="true" />
                    {mod.title}
                  </CardTitle>
                  {mod.description && <CardDescription>{mod.description}</CardDescription>}
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3 text-center">
                    <div>
                      <p className="text-lg font-bold text-slate-900">{mod.enrolledCount}</p>
                      <p className="text-xs text-slate-500">Students</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-slate-900">{mod.assignmentCount}</p>
                      <p className="text-xs text-slate-500">Assignments</p>
                    </div>
                    <div>
                      <p className="text-lg font-bold text-slate-900">{mod.publishedCount}</p>
                      <p className="text-xs text-slate-500">Published</p>
                    </div>
                  </div>

                  {/* Module material download + quick upload */}
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
                    {mod.materialFileName ? (
                      <a
                        href={`/api/lecturer/modules/${mod.id}/material`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-indigo-700 hover:underline"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="max-w-[180px] truncate">{mod.materialFileName}</span>
                        {mod.materialFileSize ? (
                          <span className="text-slate-400">
                            ({formatFileBytes(mod.materialFileSize)})
                          </span>
                        ) : null}
                      </a>
                    ) : (
                      <span className="text-xs text-slate-500">No module file attached</span>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        className={cn(
                          "inline-flex cursor-pointer items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100",
                          isBusy && "pointer-events-none opacity-50",
                        )}
                      >
                        <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{mod.materialFileName ? "Replace File" : "Upload File"}</span>
                        <input
                          type="file"
                          className="sr-only"
                          accept={ALLOWED_MODULE_MATERIAL_EXTENSIONS.join(",")}
                          disabled={isBusy}
                          onChange={(e) => {
                            const picked = e.target.files?.[0] ?? null;
                            e.target.value = "";
                            void handleQuickFileUpload(mod.id, picked);
                          }}
                        />
                      </label>
                      {mod.materialFileName && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRemoveModuleFile(mod)}
                          className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/lecturer/assignments/new?moduleId=${mod.id}`}
                      className="text-xs font-semibold text-indigo-700 hover:underline"
                    >
                      + New Assignment
                    </Link>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => {
                          setConfirmDeleteId(null);
                          setEditingModuleId(null);
                          setEnrollingModuleId(isEnrolling ? null : mod.id);
                          setStudentEmailInput("");
                        }}
                      >
                        <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                        Enroll
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => openEditForm(mod)}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>

                      {isConfirmingDelete ? (
                        <>
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            isLoading={isBusy}
                            onClick={() => handleDeleteModule(mod)}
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
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => {
                            setEditingModuleId(null);
                            setEnrollingModuleId(null);
                            setConfirmDeleteId(mod.id);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="space-y-3 border-t border-slate-200 pt-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input
                          label="Module Code"
                          value={editValues.code}
                          onChange={(e) =>
                            setEditValues((v) => ({ ...v, code: e.target.value }))
                          }
                        />
                        <Input
                          label="Semester"
                          value={editValues.semester}
                          onChange={(e) =>
                            setEditValues((v) => ({ ...v, semester: e.target.value }))
                          }
                        />
                      </div>

                      <Input
                        label="Module Title"
                        value={editValues.title}
                        onChange={(e) =>
                          setEditValues((v) => ({ ...v, title: e.target.value }))
                        }
                      />

                      <Input
                        label="Description (Optional)"
                        value={editValues.description}
                        onChange={(e) =>
                          setEditValues((v) => ({ ...v, description: e.target.value }))
                        }
                      />

                      <div className="space-y-1">
                        <label
                          htmlFor={`edit-file-${mod.id}`}
                          className="block text-xs font-medium text-slate-700"
                        >
                          Replace / Attach Module File (Optional)
                        </label>
                        <input
                          key={editFileKey}
                          id={`edit-file-${mod.id}`}
                          type="file"
                          accept={ALLOWED_MODULE_MATERIAL_EXTENSIONS.join(",")}
                          onChange={(e) => setEditFile(e.target.files?.[0] ?? null)}
                          className="block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-indigo-700"
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          isLoading={isBusy}
                          onClick={() => handleSaveEdit(mod.id)}
                        >
                          Save Changes
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => setEditingModuleId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}

                  {isEnrolling && (
                    <div className="space-y-3 border-t border-slate-100 pt-3">
                      <label
                        htmlFor={`enroll-${mod.id}`}
                        className="flex items-center gap-1.5 text-xs font-medium text-slate-700"
                      >
                        <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        Student University Email
                      </label>
                      <div className="flex gap-2">
                        <input
                          id={`enroll-${mod.id}`}
                          type="email"
                          value={studentEmailInput}
                          onChange={(e) => setStudentEmailInput(e.target.value)}
                          placeholder="student@university.edu"
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-100"
                        />
                        <Button
                          type="button"
                          size="sm"
                          isLoading={enrollBusy}
                          onClick={() => handleEnrollStudent(mod.id)}
                        >
                          Add
                        </Button>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <p className="text-xs font-medium text-slate-600">
                          Enrolled Students ({mod.enrolledStudents.length})
                        </p>
                        {mod.enrolledStudents.length === 0 ? (
                          <p className="text-xs text-slate-400">
                            No students enrolled in this module yet.
                          </p>
                        ) : (
                          <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/50">
                            {mod.enrolledStudents.map((student) => (
                              <li
                                key={student.id}
                                className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"
                              >
                                <div className="min-w-0">
                                  <span className="font-medium text-slate-800">
                                    {student.fullName}
                                  </span>{" "}
                                  <span className="text-slate-500">
                                    ({student.email})
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  disabled={enrollBusy}
                                  onClick={() => void handleUnenrollStudent(mod.id, student)}
                                  className="shrink-0 rounded border border-rose-200 bg-white px-2 py-0.5 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                >
                                  Remove
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
