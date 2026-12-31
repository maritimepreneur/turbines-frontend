"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Eye,
  Filter,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
  Zap,
} from "lucide-react";
import { ConfirmationModal } from "@/components/modals/ConfirmationModal";
import {
  Team,
  TeamOptions,
  TeamPayload,
  TeamStatus,
  teamService,
} from "@/services/teamService";

const STATUSES: TeamStatus[] = ["Active", "Deployed", "Standby"];

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (response?.data?.message) return response.data.message;
  }
  return error instanceof Error ? error.message : fallback;
}

function statusStyle(status: TeamStatus) {
  if (status === "Deployed") return "bg-sky-100 text-sky-700";
  if (status === "Standby") return "bg-amber-100 text-amber-700";
  return "bg-emerald-100 text-emerald-700";
}

function initials(name: string | null | undefined) {
  return (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export default function OperationTeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [formTeam, setFormTeam] = useState<Team | null | undefined>(undefined);
  const [detailsTeam, setDetailsTeam] = useState<Team | null>(null);
  const [teamToDelete, setTeamToDelete] = useState<Team | null>(null);
  const [deletingTeamId, setDeletingTeamId] = useState<number | null>(null);
  const [notice, setNotice] = useState<{
    message: string;
    type: "success" | "error";
  } | null>(null);

  useEffect(() => {
    let active = true;
    teamService
      .getTeams()
      .then((result) => {
        if (active) setTeams(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(getErrorMessage(requestError, "Unable to load teams."));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const visibleTeams = useMemo(() => {
    const query = search.trim().toLowerCase();
    return teams.filter((team) => {
      const matchesSearch =
        !query ||
        [team.code, team.name, team.division, team.project_name, team.team_lead_name]
          .filter(Boolean)
          .some((value) => value?.toLowerCase().includes(query));
      return matchesSearch && (!statusFilter || team.status === statusFilter);
    });
  }, [teams, search, statusFilter]);

  function refreshTeams() {
    setError("");
    setIsLoading(true);
    setRefreshKey((key) => key + 1);
  }

  async function saveTeam(payload: TeamPayload) {
    try {
      if (formTeam) {
        await teamService.updateTeam(formTeam.id, payload);
        setNotice({ message: "Team updated successfully.", type: "success" });
      } else {
        await teamService.createTeam(payload);
        setNotice({ message: "Team added successfully.", type: "success" });
      }
      setFormTeam(undefined);
      setIsLoading(true);
      setRefreshKey((key) => key + 1);
    } catch (saveError) {
      throw new Error(getErrorMessage(saveError, "Unable to save the team."));
    }
  }

  async function handleDeleteTeam() {
    const team = teamToDelete;
    if (!team) return;

    setDeletingTeamId(team.id);
    try {
      await teamService.deleteTeam(team.id);
      setNotice({ message: "Team deleted successfully.", type: "success" });
      setIsLoading(true);
      setRefreshKey((key) => key + 1);
    } catch (deleteError) {
      setNotice({
        message: getErrorMessage(deleteError, "Unable to delete the team."),
        type: "error",
      });
    } finally {
      setDeletingTeamId(null);
    }
  }

  const totalMembers = teams.reduce((count, team) => count + team.member_count, 0);
  const deployedTeams = teams.filter((team) => team.status === "Deployed").length;

  return (
    <div className="text-slate-900">
      <header className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-slate-400">
            Operation / <span className="text-slate-600">Teams</span>
          </p>
          <h1 className="mt-1 text-xl font-semibold text-slate-950 sm:text-2xl">Teams</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatChip icon={<Users size={14} />} value={teams.length} label="Teams" />
          <StatChip icon={<Users size={14} />} value={totalMembers} label="People" />
          <StatChip icon={<Zap size={14} />} value={deployedTeams} label="Deployed" />
        </div>
      </header>

      <section className="mb-5 rounded-xl border border-slate-100 bg-white p-3 shadow-sm sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowFilters((visible) => !visible)}
              aria-expanded={showFilters}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600"
            >
              <Filter size={15} />
              Filter
              {statusFilter && (
                <span className="rounded-full bg-white px-2 py-0.5 text-xs text-sky-600">
                  1
                </span>
              )}
            </button>
            <label className="flex h-10 w-full items-center gap-2 rounded-lg border border-slate-300 px-3 text-slate-500 focus-within:border-sky-500 sm:w-64">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name..."
                aria-label="Search teams"
                className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
            </label>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <button
              type="button"
              onClick={refreshTeams}
              disabled={isLoading}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 disabled:opacity-50 sm:flex-none"
            >
              <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setFormTeam(null)}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 sm:flex-none"
            >
              <Plus size={16} />
              Add
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 p-3">
            <label htmlFor="team-status" className="text-sm text-slate-600">
              Status
            </label>
            <select
              id="team-status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            {statusFilter && (
              <button
                type="button"
                onClick={() => setStatusFilter("")}
                className="text-sm text-sky-600 hover:text-sky-700"
              >
                Clear filter
              </button>
            )}
          </div>
        )}
      </section>

      {isLoading ? (
        <div className="flex min-h-56 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
          <span className="mr-3 inline-block h-7 w-7 animate-spin rounded-full border-4 border-sky-500 border-t-transparent" />
          Loading teams...
        </div>
      ) : error ? (
        <div className="rounded-xl bg-white p-12 text-center shadow-sm">
          <p className="font-medium text-red-600">{error}</p>
          <button
            type="button"
            onClick={refreshTeams}
            className="mt-3 text-sm font-medium text-sky-600 hover:text-sky-700"
          >
            Try again
          </button>
        </div>
      ) : visibleTeams.length === 0 ? (
        <div className="rounded-xl bg-white p-12 text-center shadow-sm">
          <p className="font-medium text-slate-800">
            {teams.length ? "No teams match your search." : "No teams available"}
          </p>
          {!teams.length && (
            <p className="mt-1 text-sm text-slate-500">
              Teams saved in the system will appear here.
            </p>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visibleTeams.map((team) => (
            <article
              key={team.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs text-slate-500">{team.code}</span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle(team.status)}`}
                >
                  {team.status}
                </span>
              </div>
              <h2 className="mt-2 break-words font-semibold text-slate-950">{team.name}</h2>
              <p className="text-xs text-slate-500">{team.division}</p>

              <div className="my-4 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-xs font-medium text-sky-700">
                    {initials(team.team_lead_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-800">
                      {team.team_lead_name || "No team lead"}
                    </p>
                    <p className="text-xs text-slate-500">Team Lead</p>
                  </div>
                  <span className="whitespace-nowrap text-xs text-slate-500">
                    {team.member_count} {team.member_count === 1 ? "person" : "people"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-xs text-slate-500">
                  {team.project_name || "No project assigned"}
                </p>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailsTeam(team)}
                    className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2.5 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-200"
                  >
                    <Eye size={13} />
                    Details
                  </button>
                  <button
                    type="button"
                    title="Edit team"
                    aria-label={`Edit ${team.name}`}
                    onClick={() => setFormTeam(team)}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-sky-600"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    title="Delete team"
                    aria-label={`Delete ${team.name}`}
                    disabled={deletingTeamId !== null}
                    onClick={() => setTeamToDelete(team)}
                    className="rounded-md p-1.5 text-red-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmationModal
        isOpen={teamToDelete !== null}
        onClose={() => setTeamToDelete(null)}
        onConfirm={() => {
          void handleDeleteTeam();
        }}
        title="Delete team"
        message={`Delete "${teamToDelete?.name}"? Its team member records will also be deleted.`}
        confirmText="Delete"
        cancelText="Cancel"
        type="reject"
      />

      {formTeam !== undefined && (
        <TeamFormModal
          key={formTeam?.id ?? "new-team"}
          team={formTeam}
          onClose={() => setFormTeam(undefined)}
          onSave={saveTeam}
        />
      )}

      {detailsTeam && (
        <TeamDetailsModal
          team={detailsTeam}
          onClose={() => setDetailsTeam(null)}
        />
      )}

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
    </div>
  );
}

function StatChip({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) {
  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 shadow-sm">
      <span className="text-sky-600">{icon}</span>
      <strong className="text-slate-900">{value}</strong>
      {label}
    </div>
  );
}

function TeamDetailsModal({
  team,
  onClose,
}: {
  team: Team;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="team-details-title"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:max-h-[90vh] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-400">
              Operation / Teams / {team.code}
            </p>
            <h2
              id="team-details-title"
              className="mt-1 text-xl font-semibold text-slate-950"
            >
              {team.name}
            </h2>
            <p className="text-sm text-slate-500">{team.division}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close team details"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>

        <dl className="mt-5 grid grid-cols-1 gap-3 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-2 sm:p-4">
          <div>
            <dt className="text-xs text-slate-500">Status</dt>
            <dd className="mt-1 font-medium text-slate-800">{team.status}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Project</dt>
            <dd className="mt-1 font-medium text-slate-800">
              {team.project_name || "No project assigned"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-slate-500">Team Lead</dt>
            <dd className="mt-1 font-medium text-slate-800">
              {team.team_lead_name || "—"}
            </dd>
          </div>
        </dl>

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold text-slate-900">Team members</h3>
            <span className="text-xs text-slate-500">
              {team.members.length} people
            </span>
          </div>
          {team.members.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
              No members have been added to this team.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
              {team.members.map((member) => (
                <li
                  key={member.id}
                  className="flex items-center gap-3 px-3 py-3"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-medium text-sky-700">
                    {initials(member.employee_name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {member.employee_name}
                    </p>
                    <p className="text-xs text-slate-500">{member.role_title}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

interface TeamMemberForm {
  employee_name: string;
  role_title: string;
}

function TeamFormModal({
  team,
  onClose,
  onSave,
}: {
  team: Team | null;
  onClose: () => void;
  onSave: (payload: TeamPayload) => Promise<void>;
}) {
  const [options, setOptions] = useState<TeamOptions | null>(null);
  const [optionsError, setOptionsError] = useState("");
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [name, setName] = useState(team?.name ?? "");
  const [division, setDivision] = useState(team?.division ?? "");
  const [status, setStatus] = useState<TeamStatus>(team?.status ?? "Active");
  const [projectId, setProjectId] = useState(
    team?.project_id?.toString() ?? "",
  );
  const [teamLeadName, setTeamLeadName] = useState(team?.team_lead_name ?? "");
  const [members, setMembers] = useState<TeamMemberForm[]>(
    team?.members.map((member) => ({
      employee_name: member.employee_name,
      role_title: member.role_title,
    })) ?? [],
  );

  async function loadOptions() {
    setIsLoadingOptions(true);
    setOptionsError("");
    try {
      setOptions(await teamService.getOptions());
    } catch (loadError) {
      setOptionsError(getErrorMessage(loadError, "Unable to load team options."));
    } finally {
      setIsLoadingOptions(false);
    }
  }

  useEffect(() => {
    void loadOptions();
  }, []);

  function addMember() {
    setMembers((current) => [
      ...current,
      { employee_name: "", role_title: "" },
    ]);
  }

  function updateMember(index: number, patch: Partial<TeamMemberForm>) {
    const previousName = members[index]?.employee_name ?? "";
    if (
      patch.employee_name !== undefined &&
      previousName.trim().toLocaleLowerCase() ===
        teamLeadName.trim().toLocaleLowerCase()
    ) {
      setTeamLeadName(patch.employee_name);
    }
    setMembers((current) =>
      current.map((member, memberIndex) =>
        memberIndex === index ? { ...member, ...patch } : member,
      ),
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    const memberNames = members.map((member) =>
      member.employee_name.trim().toLocaleLowerCase(),
    );
    if (
      !members.length ||
      members.some(
        (member) => !member.employee_name.trim() || !member.role_title.trim(),
      )
    ) {
      setFormError("Add at least one member and enter a role for each person.");
      return;
    }
    if (new Set(memberNames).size !== memberNames.length) {
      setFormError("Each team member must have a unique name.");
      return;
    }
    if (
      !teamLeadName ||
      !memberNames.includes(teamLeadName.trim().toLocaleLowerCase())
    ) {
      setFormError("Choose a team lead from the team members.");
      return;
    }

    setIsSaving(true);
    try {
      await onSave({
        name: name.trim(),
        division: division.trim(),
        status,
        project_id: projectId ? Number(projectId) : null,
        team_lead_name: teamLeadName.trim(),
        members: members.map((member) => ({
          employee_name: member.employee_name.trim(),
          role_title: member.role_title.trim(),
        })),
      });
    } catch (saveError) {
      setFormError(getErrorMessage(saveError, "Unable to save this team."));
    } finally {
      setIsSaving(false);
    }
  }

  const teamLeadOptions = Array.from(
    new Set(
      members
        .map((member) => member.employee_name.trim())
        .filter((memberName) => memberName.length > 0),
    ),
  );
  const isEdit = team !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="team-form-title"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:max-h-[92vh] sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <div>
            <p className="text-sm text-slate-400">Operation / Teams</p>
            <h2
              id="team-form-title"
              className="mt-1 text-xl font-semibold text-slate-950"
            >
              {isEdit ? "Edit Team" : "Add Team"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close team form"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>

        {isLoadingOptions ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading project options...
          </div>
        ) : optionsError ? (
          <div className="py-8 text-center">
            <p role="alert" className="text-sm text-red-600">
              {optionsError}
            </p>
            <button
              type="button"
              onClick={() => void loadOptions()}
              className="mt-3 text-sm font-medium text-sky-600"
            >
              Try again
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Team name
                <input
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Division
                <input
                  required
                  value={division}
                  onChange={(event) => setDivision(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500"
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Status
                <select
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as TeamStatus)
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {(options?.statuses ?? STATUSES).map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Project
                <select
                  value={projectId}
                  onChange={(event) => setProjectId(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">No project assigned</option>
                  {options?.projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Team members
                  </h3>
                  <p className="text-xs text-slate-500">
                    Enter each team member&apos;s name and role.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addMember}
                  className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-3 py-2 text-xs font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-50"
                >
                  <Plus size={14} />
                  Add member
                </button>
              </div>

              {members.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500">
                  Add a team member by entering their name below.
                </p>
              ) : (
                <div className="space-y-2">
                  {members.map((member, index) => {
                    return (
                      <div
                        key={`member-${index}`}
                        className="grid gap-2 rounded-lg bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_auto]"
                      >
                        <input
                          required
                          aria-label={`Team member ${index + 1}`}
                          value={member.employee_name}
                          onChange={(event) =>
                            updateMember(index, {
                              employee_name: event.target.value,
                            })
                          }
                          placeholder="Employee name"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                        <input
                          required
                          aria-label={`Role for team member ${index + 1}`}
                          value={member.role_title}
                          onChange={(event) =>
                            updateMember(index, {
                              role_title: event.target.value,
                            })
                          }
                          placeholder="Role, e.g. Software Engineer"
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                        <button
                          type="button"
                          aria-label={`Remove team member ${index + 1}`}
                          onClick={() => {
                            const removedName = members[index].employee_name;
                            setMembers((current) =>
                              current.filter((_, itemIndex) => itemIndex !== index),
                            );
                            if (
                              teamLeadName.trim().toLocaleLowerCase() ===
                              removedName.trim().toLocaleLowerCase()
                            ) {
                              setTeamLeadName("");
                            }
                          }}
                          className="flex items-center justify-center rounded-lg px-2 text-red-500 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <label className="mt-4 block text-sm font-medium text-slate-700">
                Team lead
                <select
                  required
                  value={teamLeadName}
                  onChange={(event) => setTeamLeadName(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Choose a team member</option>
                  {teamLeadOptions.map((memberName) => (
                    <option key={memberName} value={memberName}>
                      {memberName}
                    </option>
                  ))}
                </select>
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
                className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 disabled:opacity-50"
              >
                {isSaving ? "Saving..." : isEdit ? "Save Changes" : "Add Team"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
