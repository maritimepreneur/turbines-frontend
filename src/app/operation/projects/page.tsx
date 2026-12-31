"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Eye,
  Filter,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { ConfirmationModal } from "@/components/modals/ConfirmationModal";
import {
  Project,
  ProjectPayload,
  projectService,
} from "@/services/projectService";

const PROJECT_STAGES = [
  "Concept",
  "Planning",
  "Execution",
  "Monitoring",
  "Closing",
];

const PROJECT_TYPES = [
  "Other",
  "BECdex Certification",
  "CBEc Training Course",
  "Maritime Professional",
];

const PAYMENT_TYPES = ["Cash", "Cashless", "Digital/Electronic"];

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (response?.data?.message) return response.data.message;
  }
  return error instanceof Error ? error.message : fallback;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function stageStyle(stage: string) {
  switch (stage) {
    case "Execution":
    case "Monitoring":
      return "bg-sky-100 text-sky-700";
    case "Closing":
      return "bg-slate-100 text-slate-600";
    case "Planning":
      return "bg-amber-100 text-amber-700";
    default:
      return "bg-emerald-100 text-emerald-700";
  }
}

export default function OperationProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [selectedStage, setSelectedStage] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [deletingProjectId, setDeletingProjectId] = useState<number | null>(
    null,
  );
  const [modalMode, setModalMode] = useState<"view" | "edit" | "add" | null>(
    null,
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setIsLoading(true);
      setError("");

      try {
        const result = await projectService.getProjects(
          {
            page_number: page,
            page_size: pageSize,
            sort_by: "id",
            sort_order: "DESC",
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(selectedStage ? { current_stages: selectedStage } : {}),
          },
          controller.signal,
        );
        setProjects(result.data.list);
        setTotalItems(result.data.pagination.total_items);
        setTotalPages(result.data.pagination.total_pages);
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(requestError, "Failed to load projects."));
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }, search.trim() ? 350 : 0);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [page, pageSize, search, selectedStage, refreshKey]);

  const closeModal = useCallback(() => {
    setModalMode(null);
    setActiveProject(null);
  }, []);

  async function handleSave(payload: ProjectPayload) {
    try {
      if (modalMode === "edit" && activeProject) {
        await projectService.updateProject(activeProject.id, payload);
        setNotice({ message: "Project updated successfully.", type: "success" });
      } else {
        await projectService.createProject(payload);
        setNotice({ message: "Project added successfully.", type: "success" });
        setPage(1);
      }
      closeModal();
      setRefreshKey((key) => key + 1);
    } catch (saveError) {
      throw new Error(getErrorMessage(saveError, "Unable to save the project."));
    }
  }

  async function handleDeleteProject() {
    const project = projectToDelete;
    if (!project) return;

    setDeletingProjectId(project.id);
    try {
      await projectService.deleteProject(project.id);
      setNotice({ message: "Project deleted successfully.", type: "success" });
      if (projects.length === 1 && page > 1) {
        setPage((current) => current - 1);
      }
      setRefreshKey((key) => key + 1);
    } catch (deleteError) {
      setNotice({
        message: getErrorMessage(deleteError, "Unable to delete the project."),
        type: "error",
      });
    } finally {
      setDeletingProjectId(null);
    }
  }

  return (
    <div className="text-slate-900">
      <header className="mb-4 sm:mb-6">
        <p className="text-sm text-slate-400">
          Operation / <span className="text-slate-600">Projects</span>
        </p>
        <h1 className="mt-1 text-xl font-semibold text-slate-950 sm:text-2xl">Projects</h1>
      </header>

      <section className="min-h-[400px] rounded-xl border border-slate-100 bg-white p-3 shadow-sm sm:p-4 md:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((visible) => !visible)}
              aria-expanded={showFilters}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-sky-600"
            >
              <Filter size={16} />
              Filter
              {selectedStage && (
                <span className="rounded-full bg-white px-2 py-0.5 text-xs text-sky-600">
                  1
                </span>
              )}
            </button>
            <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-300 px-3 text-slate-500 focus-within:border-sky-500 sm:w-64 sm:flex-none">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => {
                  setPage(1);
                  setSearch(event.target.value);
                }}
                placeholder="Search by name..."
                aria-label="Search projects by name"
                className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </label>
          </div>

          <div className="flex w-full gap-2 sm:w-auto">
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              disabled={isLoading}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 disabled:opacity-60 sm:flex-none sm:px-4"
            >
              <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveProject(null);
                setModalMode("add");
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-sky-500 px-3 py-2 text-sm font-medium text-white transition hover:bg-sky-600 sm:flex-none sm:px-4"
            >
              <Plus size={16} />
              Add
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="mb-4 flex flex-col items-stretch gap-3 rounded-lg bg-slate-50 p-3 sm:flex-row sm:flex-wrap sm:items-center">
            <label htmlFor="project-stage" className="text-sm text-slate-600">
              Project stage
            </label>
            <select
              id="project-stage"
              value={selectedStage}
              onChange={(event) => {
                setPage(1);
                setSelectedStage(event.target.value);
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 sm:w-auto"
            >
              <option value="">All stages</option>
              {PROJECT_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
            {selectedStage && (
              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  setSelectedStage("");
                }}
                className="text-sm text-sky-600 hover:text-sky-700"
              >
                Clear filter
              </button>
            )}
          </div>
        )}

        <div className="hidden overflow-x-auto 2xl:block">
          <table className="w-full min-w-[850px] border-collapse text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs font-medium text-slate-600">
                <th className="px-3 py-3">Project ID</th>
                <th className="px-3 py-3">Name</th>
                <th className="px-3 py-3">Client</th>
                <th className="px-3 py-3">Location</th>
                <th className="px-3 py-3">Status</th>
                <th className="px-3 py-3">Start Date</th>
                <th className="px-3 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="h-64 text-center text-slate-500">
                    <span className="inline-block h-7 w-7 animate-spin rounded-full border-4 border-sky-500 border-t-transparent align-middle" />
                    <span className="ml-3 align-middle">Loading projects...</span>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={7} className="h-64 px-6 text-center">
                    <p className="font-medium text-red-600">{error}</p>
                    <button
                      type="button"
                      onClick={() => setRefreshKey((key) => key + 1)}
                      className="mt-3 text-sm font-medium text-sky-600 hover:text-sky-700"
                    >
                      Try again
                    </button>
                  </td>
                </tr>
              ) : projects.length === 0 ? (
                <tr>
                  <td colSpan={7} className="h-64 px-6 text-center">
                    <p className="font-medium text-slate-800">
                      No projects available
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Projects recorded in the system will appear here.
                    </p>
                  </td>
                </tr>
              ) : (
                projects.map((project) => (
                  <tr key={project.id} className="text-slate-600">
                    <td className="whitespace-nowrap px-3 py-4 text-xs text-slate-700">
                      {project.code}
                    </td>
                    <td className="max-w-56 px-3 py-4 font-medium text-slate-900">
                      {project.name}
                    </td>
                    <td className="max-w-52 px-3 py-4">
                      {project.client_name || project.partner_name || "—"}
                    </td>
                    <td className="px-3 py-4">{project.location}</td>
                    <td className="px-3 py-4">
                      <span
                        className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${stageStyle(project.current_stages)}`}
                      >
                        {project.current_stages}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4">
                      {formatDate(project.start_date)}
                      {project.start_time && (
                        <span className="mt-1 block text-xs text-slate-400">
                          {project.start_time.slice(0, 5)}
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-4">
                      <div className="flex items-center justify-center gap-3">
                        <button
                          type="button"
                          title="View project"
                          aria-label={`View ${project.name}`}
                          onClick={() => {
                            setActiveProject(project);
                            setModalMode("view");
                          }}
                          className="text-slate-600 transition hover:text-sky-600"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          title="Edit project"
                          aria-label={`Edit ${project.name}`}
                          onClick={() => {
                            setActiveProject(project);
                            setModalMode("edit");
                          }}
                          className="text-slate-600 transition hover:text-sky-600"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          type="button"
                          title="Delete project"
                          aria-label={`Delete ${project.name}`}
                          disabled={deletingProjectId !== null}
                          onClick={() => setProjectToDelete(project)}
                          className="text-red-500 transition hover:text-red-700 disabled:opacity-40"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="space-y-3 2xl:hidden">
          {isLoading ? (
            <div className="flex min-h-48 items-center justify-center gap-3 text-sm text-slate-500">
              <span className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-sky-500 border-t-transparent" />
              Loading projects...
            </div>
          ) : error ? (
            <div className="py-10 text-center">
              <p className="font-medium text-red-600">{error}</p>
              <button
                type="button"
                onClick={() => setRefreshKey((key) => key + 1)}
                className="mt-3 text-sm font-medium text-sky-600 hover:text-sky-700"
              >
                Try again
              </button>
            </div>
          ) : projects.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-medium text-slate-800">No projects available</p>
              <p className="mt-1 text-sm text-slate-500">
                Projects recorded in the system will appear here.
              </p>
            </div>
          ) : (
            projects.map((project) => (
              <article
                key={project.id}
                className="min-w-0 rounded-lg border border-slate-200 p-3 sm:p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs text-slate-500">{project.code}</p>
                    <h2 className="mt-1 break-words font-semibold text-slate-900">
                      {project.name}
                    </h2>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${stageStyle(project.current_stages)}`}
                  >
                    {project.current_stages}
                  </span>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                  <div className="min-w-0">
                    <dt className="text-slate-400">Client</dt>
                    <dd className="mt-0.5 truncate text-slate-700">
                      {project.client_name || project.partner_name || "—"}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-slate-400">Location</dt>
                    <dd className="mt-0.5 truncate text-slate-700">
                      {project.location || "—"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400">Start Date</dt>
                    <dd className="mt-0.5 text-slate-700">
                      {formatDate(project.start_date)}
                      {project.start_time && ` · ${project.start_time.slice(0, 5)}`}
                    </dd>
                  </div>
                </dl>
                <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProject(project);
                      setModalMode("view");
                    }}
                    className="inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    aria-label={`View ${project.name}`}
                  >
                    <Eye size={15} />
                    View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProject(project);
                      setModalMode("edit");
                    }}
                    className="inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-xs font-medium text-sky-700 hover:bg-sky-50"
                    aria-label={`Edit ${project.name}`}
                  >
                    <Pencil size={15} />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={deletingProjectId !== null}
                    onClick={() => setProjectToDelete(project)}
                    className="inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40"
                    aria-label={`Delete ${project.name}`}
                  >
                    <Trash2 size={15} />
                    Delete
                  </button>
                </div>
              </article>
            ))
          )}
        </div>

        {!isLoading && !error && totalItems > 0 && (
          <div className="mt-4 flex flex-col gap-3 border-t border-slate-200 pt-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <label className="flex items-center gap-2 text-slate-600">
              Show
              <select
                value={pageSize}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"
              >
                {[5, 10, 25, 50].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              entries
            </label>
            <span className="text-slate-600">
              Page {page} of {Math.max(totalPages, 1)} ({totalItems} projects)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      <ConfirmationModal
        isOpen={projectToDelete !== null}
        onClose={() => setProjectToDelete(null)}
        onConfirm={() => {
          void handleDeleteProject();
        }}
        title="Delete project"
        message={`Delete "${projectToDelete?.name}"? Any linked documents will be kept and unlinked from this project.`}
        confirmText="Delete"
        cancelText="Cancel"
        type="reject"
      />

      {notice && (
        <div
          role={notice.type === "error" ? "alert" : "status"}
          className={`fixed left-3 right-3 top-20 z-50 rounded-lg border bg-white px-4 py-3 text-sm shadow-lg sm:left-auto sm:right-5 sm:top-5 ${
            notice.type === "error"
              ? "border-red-200 text-red-700"
              : "border-emerald-200 text-emerald-700"
          }`}
        >
          <div className="flex items-center gap-3">
            {notice.message}
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setNotice(null)}
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {modalMode && (
        <ProjectModal
          mode={modalMode}
          project={activeProject}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function ProjectModal({
  mode,
  project,
  onClose,
  onSave,
}: {
  mode: "view" | "edit" | "add";
  project: Project | null;
  onClose: () => void;
  onSave: (payload: ProjectPayload) => Promise<void>;
}) {
  const isReadOnly = mode === "view";
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState({
    name: project?.name ?? "",
    client_name: project?.client_name ?? project?.partner_name ?? "",
    location: project?.location ?? "",
    type: project?.type ?? PROJECT_TYPES[0],
    duration: project?.duration ?? "",
    start_date: project?.start_date?.slice(0, 10) ?? "",
    start_time: project?.start_time?.slice(0, 5) ?? "",
    end_date: project?.end_date?.slice(0, 10) ?? "",
    end_time: project?.end_time?.slice(0, 5) ?? "",
    payment_type: project?.payment_type ?? PAYMENT_TYPES[0],
    description: project?.description ?? "",
    current_stages: project?.current_stages ?? PROJECT_STAGES[0],
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setIsSaving(true);
    try {
      await onSave({
        ...form,
        client_name: form.client_name.trim(),
        end_date: form.end_date || null,
        end_time: form.end_time || null,
        partner_id:
          project?.partner_id &&
          form.client_name.trim() ===
            (project.client_name || project.partner_name || "").trim()
            ? project.partner_id
            : null,
      });
    } catch (saveError) {
      setFormError(
        getErrorMessage(saveError, "Unable to save the project. Please try again."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  function fieldClass(disabled: boolean) {
    return `mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none focus:border-sky-500 ${
      disabled ? "bg-slate-50" : "bg-white"
    }`;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-2 sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        className="max-h-[calc(100dvh-1rem)] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:max-h-[90vh] sm:p-6"
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-400">
              Operation / Projects
              {mode !== "add" && project?.code ? ` / ${project.code}` : ""}
            </p>
            <h2
              id="project-modal-title"
              className="mt-1 text-xl font-semibold text-slate-950"
            >
              {mode === "add"
                ? "Add Project"
                : mode === "edit"
                  ? "Edit Project"
                  : "Project Details"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        {isReadOnly && project ? (
          <dl className="grid gap-4 sm:grid-cols-2">
            {[
              ["Project ID", project.code],
              ["Name", project.name],
              ["Client", project.client_name || project.partner_name || "—"],
              ["Location", project.location],
              ["Status", project.current_stages],
              ["Start Date", formatDate(project.start_date)],
              ["Start Time", project.start_time?.slice(0, 5) || "—"],
              ["End Date", formatDate(project.end_date)],
              ["End Time", project.end_time?.slice(0, 5) || "—"],
              ["Type", project.type],
              ["Duration", project.duration],
              ["Payment Type", project.payment_type],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                  {label}
                </dt>
                <dd className="mt-1 text-sm text-slate-800">{value}</dd>
              </div>
            ))}
            <div className="sm:col-span-2">
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Description
              </dt>
              <dd className="mt-1 whitespace-pre-wrap text-sm text-slate-800">
                {project.description || "—"}
              </dd>
            </div>
          </dl>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Project name
                <input
                  required
                  maxLength={255}
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  className={fieldClass(false)}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Client
                <input
                  type="text"
                  value={form.client_name}
                  onChange={(event) =>
                    setForm({ ...form, client_name: event.target.value })
                  }
                  placeholder="Enter client name"
                  className={fieldClass(false)}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Location
                <input
                  required
                  value={form.location}
                  onChange={(event) =>
                    setForm({ ...form, location: event.target.value })
                  }
                  className={fieldClass(false)}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Status
                <select
                  value={form.current_stages}
                  onChange={(event) =>
                    setForm({ ...form, current_stages: event.target.value })
                  }
                  className={fieldClass(false)}
                >
                  {PROJECT_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Start date
                <input
                  required
                  type="date"
                  value={form.start_date}
                  onChange={(event) =>
                    setForm({ ...form, start_date: event.target.value })
                  }
                  className={fieldClass(false)}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Start time
                <input
                  required
                  type="time"
                  value={form.start_time}
                  onChange={(event) =>
                    setForm({ ...form, start_time: event.target.value })
                  }
                  className={fieldClass(false)}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                End date
                <input
                  type="date"
                  value={form.end_date}
                  onChange={(event) =>
                    setForm({ ...form, end_date: event.target.value })
                  }
                  className={fieldClass(false)}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                End time
                <input
                  type="time"
                  value={form.end_time}
                  onChange={(event) =>
                    setForm({ ...form, end_time: event.target.value })
                  }
                  className={fieldClass(false)}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Project type
                <select
                  value={form.type}
                  onChange={(event) =>
                    setForm({ ...form, type: event.target.value })
                  }
                  className={fieldClass(false)}
                >
                  {PROJECT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Duration
                <input
                  required
                  value={form.duration}
                  onChange={(event) =>
                    setForm({ ...form, duration: event.target.value })
                  }
                  placeholder="e.g. 6 months"
                  className={fieldClass(false)}
                />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Payment type
                <select
                  value={form.payment_type}
                  onChange={(event) =>
                    setForm({ ...form, payment_type: event.target.value })
                  }
                  className={fieldClass(false)}
                >
                  {PAYMENT_TYPES.map((paymentType) => (
                    <option key={paymentType} value={paymentType}>
                      {paymentType}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Description
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  className={fieldClass(false)}
                />
              </label>
            </div>

            {formError && (
              <p role="alert" className="text-sm text-red-600">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 disabled:opacity-60"
              >
                {isSaving
                  ? "Saving..."
                  : mode === "add"
                    ? "Add Project"
                    : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
