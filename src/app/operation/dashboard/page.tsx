"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CalendarDays,
  FileText,
  FolderKanban,
  RefreshCw,
  UsersRound,
} from "lucide-react";
import axiosInstance from "@/lib/axios";
import { Project, projectService } from "@/services/projectService";
import { Team, teamService } from "@/services/teamService";

interface DashboardDocument {
  id: number;
  number: string | number;
  name: string;
  document_type: string;
  project_id: number | null;
  meta?: {
    created_at: string | null;
    updated_at: string | null;
  };
}

interface DocumentResponse {
  code: number;
  message: string;
  data: DashboardDocument[];
}

interface DashboardData {
  projects: Project[];
  teams: Team[];
  documents: DashboardDocument[];
}

interface ActivityItem {
  id: string;
  reference: string;
  activity: string;
  team: string;
  status: string;
  timestamp: number;
}

const STAGE_PROGRESS: Record<string, number> = {
  Concept: 0,
  Planning: 25,
  Execution: 50,
  Monitoring: 75,
  Closing: 100,
};

const TEAM_STATUSES = ["Active", "Deployed", "Standby"] as const;

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (response?.data?.message) return response.data.message;
  }
  return error instanceof Error ? error.message : fallback;
}

function getRecordTimestamp(meta?: {
  created_at: string | null;
  updated_at: string | null;
}) {
  const updated = meta?.updated_at ? new Date(meta.updated_at).getTime() : 0;
  const created = meta?.created_at ? new Date(meta.created_at).getTime() : 0;
  return updated || created;
}

function isRecordUpdated(meta?: {
  created_at: string | null;
  updated_at: string | null;
}) {
  if (!meta?.created_at || !meta.updated_at) return false;
  return new Date(meta.updated_at).getTime() - new Date(meta.created_at).getTime() > 60_000;
}

function formatActivityTime(timestamp: number) {
  if (!timestamp) return "—";
  return `${new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(timestamp)} WIB`;
}

function statusStyle(status: string) {
  if (["Active", "Closing", "Added"].includes(status)) {
    return "bg-emerald-100 text-emerald-700";
  }
  if (["Standby", "Planning", "Concept"].includes(status)) {
    return "bg-amber-100 text-amber-700";
  }
  if (["Updated", "Monitoring"].includes(status)) {
    return "bg-violet-100 text-violet-700";
  }
  return "bg-sky-100 text-sky-700";
}

function progressStyle(stage: string) {
  if (stage === "Concept" || stage === "Planning") return "bg-amber-500";
  if (stage === "Closing") return "bg-emerald-500";
  return "bg-sky-600";
}

export default function OperationDashboardPage() {
  const [data, setData] = useState<DashboardData>({
    projects: [],
    teams: [],
    documents: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setIsLoading(true);
      setError("");
      try {
        const [projects, teams, documentsResponse] = await Promise.all([
          projectService.getAllProjects(),
          teamService.getTeams(),
          axiosInstance.get<DocumentResponse>("/api/documents/"),
        ]);
        if (documentsResponse.data.code !== 200) {
          throw new Error(
            documentsResponse.data.message || "Unable to load documents.",
          );
        }
        if (active) {
          setData({
            projects,
            teams,
            documents: documentsResponse.data.data,
          });
        }
      } catch (loadError) {
        if (active) {
          setError(
            getErrorMessage(loadError, "Unable to load operation dashboard."),
          );
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const projectNames = useMemo(
    () => new Map(data.projects.map((project) => [project.id, project.name])),
    [data.projects],
  );
  const totalMembers = data.teams.reduce(
    (total, team) => total + team.member_count,
    0,
  );
  const operationalTeams = data.teams.filter(
    (team) => team.status === "Active" || team.status === "Deployed",
  );
  const activeProjects = data.projects.filter(
    (project) => project.current_stages !== "Closing",
  );
  const executionProjects = data.projects.filter(
    (project) => project.current_stages === "Execution",
  );
  const currentMonth = new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const progressProjects = [...activeProjects]
    .sort(
      (a, b) =>
        getRecordTimestamp(b.meta) - getRecordTimestamp(a.meta),
    )
    .slice(0, 4);

  const teamDeployment = TEAM_STATUSES.map((status) => {
    const statusTeams = data.teams.filter((team) => team.status === status);
    return {
      status,
      people: statusTeams.reduce((count, team) => count + team.member_count, 0),
      teams: statusTeams.length,
    };
  });

  const recentActivities: ActivityItem[] = [
    ...data.projects.map((project) => {
      const relatedTeams = data.teams
        .filter((team) => team.project_id === project.id)
        .map((team) => team.name);
      const updated = isRecordUpdated(project.meta);
      return {
        id: `project-${project.id}`,
        reference: project.code,
        activity: `Project ${updated ? "updated" : "added"}: ${project.name}`,
        team: relatedTeams.join(", ") || "—",
        status: project.current_stages,
        timestamp: getRecordTimestamp(project.meta),
      };
    }),
    ...data.teams.map((team) => {
      const updated = isRecordUpdated(team.meta);
      return {
        id: `team-${team.id}`,
        reference: team.code,
        activity: `Team ${updated ? "updated" : "added"}: ${team.name}`,
        team: team.name,
        status: team.status,
        timestamp: getRecordTimestamp(team.meta),
      };
    }),
    ...data.documents.map((document) => {
      const updated = isRecordUpdated(document.meta);
      return {
        id: `document-${document.id}`,
        reference: String(document.number),
        activity: `Document ${updated ? "updated" : "added"}: ${document.name}`,
        team: document.project_id
          ? projectNames.get(document.project_id) || "Project"
          : "—",
        status: updated ? "Updated" : "Added",
        timestamp: getRecordTimestamp(document.meta),
      };
    }),
  ]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 5);

  return (
    <div className="text-slate-900">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-400">
            Operation / <span className="text-slate-600">Dashboard</span>
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950">
            Operation Dashboard
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm">
            <CalendarDays size={15} />
            {currentMonth}
          </span>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      {error ? (
        <section className="rounded-xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <p role="alert" className="font-medium text-red-600">
            {error}
          </p>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            className="mt-3 text-sm font-medium text-sky-600 hover:text-sky-700"
          >
            Try again
          </button>
        </section>
      ) : (
        <>
          <section className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              icon={<FolderKanban size={16} />}
              label="Total Projects"
              value={data.projects.length}
              detail={`${activeProjects.length} active`}
              tone="green"
              isLoading={isLoading}
            />
            <MetricCard
              icon={<UsersRound size={16} />}
              label="Active Teams"
              value={operationalTeams.length}
              detail={`${totalMembers} people total`}
              tone="blue"
              isLoading={isLoading}
            />
            <MetricCard
              icon={<Activity size={16} />}
              label="In Execution"
              value={executionProjects.length}
              detail="Projects at Execution stage"
              tone="blue"
              isLoading={isLoading}
            />
            <MetricCard
              icon={<FileText size={16} />}
              label="Total Documents"
              value={data.documents.length}
              detail="Stored in database"
              tone="amber"
              isLoading={isLoading}
            />
          </section>

          <section className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(260px,1fr)]">
            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-900">
                    Project Execution Progress
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Estimated from each project&apos;s saved stage
                  </p>
                </div>
                <span className="whitespace-nowrap text-xs text-sky-700">
                  {activeProjects.length} active projects
                </span>
              </div>
              {isLoading ? (
                <LoadingRows />
              ) : progressProjects.length === 0 ? (
                <EmptyPanel message="No active projects in the database." />
              ) : (
                <div className="space-y-4">
                  {progressProjects.map((project) => {
                    const progress =
                      STAGE_PROGRESS[project.current_stages] ?? 0;
                    return (
                      <div key={project.id}>
                        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                          <div className="min-w-0 truncate text-slate-700">
                            <span className="mr-2 text-slate-400">
                              {project.code}
                            </span>
                            {project.name}
                            <span className="ml-2 text-slate-400">
                              {project.current_stages}
                            </span>
                          </div>
                          <span className="shrink-0 font-medium text-slate-600">
                            {progress}%
                          </span>
                        </div>
                        <div
                          className="h-1.5 overflow-hidden rounded-full bg-slate-100"
                          aria-label={`${project.name}: estimated ${progress}%`}
                        >
                          <div
                            className={`h-full rounded-full ${progressStyle(project.current_stages)}`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="mb-4">
                <h2 className="font-semibold text-slate-900">
                  Team Deployment
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {totalMembers} people across {data.teams.length} teams
                </p>
              </div>
              {isLoading ? (
                <LoadingRows />
              ) : data.teams.length === 0 ? (
                <EmptyPanel message="No teams in the database." />
              ) : (
                <div className="divide-y divide-slate-100">
                  {teamDeployment.map((item) => (
                    <div
                      key={item.status}
                      className="flex items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="flex items-center gap-2 text-slate-700">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            item.status === "Active"
                              ? "bg-sky-600"
                              : item.status === "Deployed"
                                ? "bg-cyan-500"
                                : "bg-amber-500"
                          }`}
                        />
                        {item.status}
                        <span className="text-xs text-slate-400">
                          ({item.teams})
                        </span>
                      </div>
                      <span className="whitespace-nowrap text-xs text-slate-600">
                        {item.people} {item.people === 1 ? "person" : "people"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">
                  Recent Operation Activity
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Latest project, team, and document records
                </p>
              </div>
              <span className="text-xs text-slate-500">
                {recentActivities.length} records
              </span>
            </div>
            {isLoading ? (
              <LoadingRows />
            ) : recentActivities.length === 0 ? (
              <EmptyPanel message="No project, team, or document activity yet." />
            ) : (
              <>
                <div className="hidden overflow-x-auto 2xl:block">
                  <table className="w-full min-w-[700px] text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th className="px-3 py-2.5 font-medium">Reference</th>
                        <th className="px-3 py-2.5 font-medium">Activity</th>
                        <th className="px-3 py-2.5 font-medium">Team / Project</th>
                        <th className="px-3 py-2.5 font-medium">Status</th>
                        <th className="px-3 py-2.5 text-right font-medium">Time</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentActivities.map((activity) => (
                        <tr key={activity.id}>
                          <td className="whitespace-nowrap px-3 py-3 text-slate-500">
                            {activity.reference}
                          </td>
                          <td className="max-w-[360px] truncate px-3 py-3 text-slate-700">
                            {activity.activity}
                          </td>
                          <td className="max-w-[200px] truncate px-3 py-3 text-slate-600">
                            {activity.team}
                          </td>
                          <td className="px-3 py-3">
                            <span
                              className={`inline-flex rounded-full px-2 py-1 text-[11px] font-medium ${statusStyle(activity.status)}`}
                            >
                              {activity.status}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3 text-right text-slate-500">
                            {formatActivityTime(activity.timestamp)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="space-y-3 2xl:hidden">
                  {recentActivities.map((activity) => (
                    <article
                      key={activity.id}
                      className="min-w-0 rounded-lg border border-slate-200 p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-slate-500">
                            {activity.reference}
                          </p>
                          <p className="mt-1 break-words text-sm font-medium text-slate-800">
                            {activity.activity}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-medium ${statusStyle(activity.status)}`}
                        >
                          {activity.status}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-500">
                        <span className="min-w-0 break-words">{activity.team}</span>
                        <span className="shrink-0">
                          {formatActivityTime(activity.timestamp)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  detail,
  tone,
  isLoading,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  detail: string;
  tone: "green" | "blue" | "amber";
  isLoading: boolean;
}) {
  const detailStyle = {
    green: "bg-emerald-100 text-emerald-700",
    blue: "bg-sky-100 text-sky-700",
    amber: "bg-amber-100 text-amber-700",
  }[tone];

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between text-slate-500">
        <span className="text-xs">{label}</span>
        <span className="text-sky-600">{icon}</span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <strong className="text-2xl font-semibold leading-none text-slate-950">
          {isLoading ? "—" : value}
        </strong>
        <span
          className={`max-w-[65%] truncate rounded-full px-2 py-1 text-[10px] ${detailStyle}`}
        >
          {detail}
        </span>
      </div>
    </article>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-4 py-1" aria-label="Loading dashboard data">
      {[0, 1, 2].map((item) => (
        <div key={item} className="h-6 animate-pulse rounded bg-slate-100" />
      ))}
    </div>
  );
}

function EmptyPanel({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
      {message}
    </p>
  );
}
