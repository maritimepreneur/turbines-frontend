"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { CalendarDays, ChevronDown, RefreshCw, Search, X } from "lucide-react";
import {
  getTrainingCourseApplicants,
  updateTrainingCourseApplicantStatus,
  type ApplicantPipelineStatus,
  type FormDataApplicant,
} from "@/services/trainingCourseApplicantService";
import { getTrainingBatches, type TrainingBatch } from "@/services/trainingBatchService";
import ApplicantCvPreview from "@/components/training-course/ApplicantCvPreview";

type ScreeningStatus = "Needs Review" | "Shortlisted" | "Waitlisted";

type Applicant = {
  id: number;
  batch: number;
  name: string;
  institution: string;
  major: string;
  scholarship: string;
  status: ScreeningStatus;
  email: string;
  phone: string;
  program: string;
  profile: FormDataApplicant;
};

const statusTabs = ["All", "Needs Review", "Shortlisted", "Waitlisted"] as const;

function mapProgram(value: string) {
  const normalized = value.trim().toLowerCase();
  if (normalized.includes("foundation") && normalized.includes("spec")) {
    return "Foundation & Spec";
  }
  if (normalized.includes("foundation")) return "Foundation";
  if (normalized.includes("specialization")) return "Specialization";
  if (normalized.includes("executive")) return "Executive";
  return value || "Other";
}

function mapApplicant(record: FormDataApplicant): Applicant | null {
  const normalized = record.status.trim().toLowerCase();
  let status: ScreeningStatus;

  if (normalized === "invited") status = "Waitlisted";
  else if (normalized === "scheduled") status = "Shortlisted";
  else if (normalized === "needs review") status = "Needs Review";
  else return null;

  return {
    id: record.id,
    batch: record.batch_number,
    name: record.nama_lengkap,
    institution: record.instansi_pendidikan_akhir || "-",
    major: record.prodi || "-",
    scholarship: record.pendaftaran,
    status,
    email: record.email_aktif ?? "",
    phone: record.nomor_whatsapp,
    program: mapProgram(record.pendaftaran),
    profile: record,
  };
}

function statusStyle(status: ScreeningStatus) {
  switch (status) {
    case "Shortlisted":
      return "bg-emerald-100 text-emerald-800";
    case "Needs Review":
      return "bg-sky-100 text-sky-800";
    case "Waitlisted":
      return "bg-amber-100 text-amber-800";
  }
}

function nextAction(status: ScreeningStatus): {
  label: string;
  nextStatus: ApplicantPipelineStatus;
} {
  if (status === "Waitlisted") return { label: "Shortlisted", nextStatus: "Scheduled" };
  if (status === "Shortlisted") return { label: "Needs Review", nextStatus: "Needs Review" };
  return { label: "Done", nextStatus: "Done" };
}

function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

export default function InterviewPage() {
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [batches, setBatches] = useState<TrainingBatch[]>([]);
  const [activeBatch, setActiveBatch] = useState<number | "All Batches">("All Batches");
  const [isBatchMenuOpen, setIsBatchMenuOpen] = useState(false);
  const [activeStatus, setActiveStatus] = useState<(typeof statusTabs)[number]>("All");
  const [selectedScholarship, setSelectedScholarship] = useState("All Scholarships");
  const [search, setSearch] = useState("");
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingApplicantId, setUpdatingApplicantId] = useState<number | null>(null);
  const [applicantsError, setApplicantsError] = useState("");
  const [batchError, setBatchError] = useState("");
  const [actionError, setActionError] = useState("");

  const loadApplicants = useCallback(async () => {
    setIsLoading(true);
    setApplicantsError("");
    try {
      const records = await getTrainingCourseApplicants();
      setApplicants(records.map(mapApplicant).filter((applicant): applicant is Applicant => applicant !== null));
    } catch (error) {
      console.error("Error loading interview applicants:", error);
      setApplicantsError(getErrorMessage(error, "Gagal memuat data interview."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadBatches = useCallback(async () => {
    setBatchError("");
    try {
      const loaded = await getTrainingBatches();
      setBatches(loaded);
      setActiveBatch((current) => {
        if (typeof current === "number" && loaded.some((batch) => batch.batch_number === current)) {
          return current;
        }
        return loaded.find((batch) => batch.is_active)?.batch_number ?? "All Batches";
      });
    } catch (error) {
      console.error("Error loading training batches:", error);
      setBatchError(getErrorMessage(error, "Gagal memuat daftar batch."));
    }
  }, []);

  useEffect(() => {
    void loadApplicants();
    void loadBatches();
  }, [loadApplicants, loadBatches]);

  const scholarshipOptions = useMemo(
    () => ["All Scholarships", ...new Set(applicants.map((applicant) => applicant.scholarship))],
    [applicants],
  );

  const filteredApplicants = useMemo(() => {
    const query = search.trim().toLowerCase();
    return applicants.filter((applicant) => {
      const matchesBatch =
        activeBatch === "All Batches" || applicant.batch === activeBatch;
      const matchesStatus = activeStatus === "All" || applicant.status === activeStatus;
      const matchesScholarship =
        selectedScholarship === "All Scholarships" ||
        applicant.scholarship === selectedScholarship;
      const matchesSearch =
        !query ||
        applicant.name.toLowerCase().includes(query) ||
        applicant.institution.toLowerCase().includes(query) ||
        applicant.major.toLowerCase().includes(query) ||
        applicant.phone.toLowerCase().includes(query);
      return matchesBatch && matchesStatus && matchesScholarship && matchesSearch;
    });
  }, [activeBatch, activeStatus, applicants, selectedScholarship, search]);

  const updateStatus = async (applicant: Applicant) => {
    const action = nextAction(applicant.status);
    setUpdatingApplicantId(applicant.id);
    setActionError("");
    try {
      await updateTrainingCourseApplicantStatus(applicant.id, action.nextStatus);
      if (action.nextStatus === "Done") {
        setApplicants((current) => current.filter((item) => item.id !== applicant.id));
      } else {
        const updatedStatus =
          action.nextStatus === "Scheduled" ? "Shortlisted" : "Needs Review";
        setApplicants((current) =>
          current.map((item) =>
            item.id === applicant.id ? { ...item, status: updatedStatus } : item,
          ),
        );
      }
    } catch (error) {
      console.error("Error updating interview status:", error);
      setActionError(getErrorMessage(error, "Gagal menyimpan perubahan status."));
    } finally {
      setUpdatingApplicantId(null);
    }
  };

  return (
    <div className="min-h-screen min-w-0 bg-[#f5f8fe] text-slate-900">
      <header className="mb-5 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-start sm:gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Training Course / <span className="font-medium text-slate-700">Interview Screening</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Scholarship Interview Screening
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsBatchMenuOpen((open) => !open)}
              aria-expanded={isBatchMenuOpen}
              aria-haspopup="listbox"
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              {activeBatch === "All Batches" ? "All Batches" : `Batch ${activeBatch}`}
              <ChevronDown size={16} className={isBatchMenuOpen ? "rotate-180 transition" : "transition"} />
            </button>
            {isBatchMenuOpen && (
              <div
                role="listbox"
                aria-label="Pilih batch interview"
                className="absolute right-0 top-full z-30 mt-2 max-h-64 w-56 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={activeBatch === "All Batches"}
                  onClick={() => {
                    setActiveBatch("All Batches");
                    setIsBatchMenuOpen(false);
                  }}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                    activeBatch === "All Batches"
                      ? "bg-sky-50 font-semibold text-sky-800"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  All Batches
                </button>
                {batches.map((batch) => (
                  <button
                    key={batch.id}
                    type="button"
                    role="option"
                    aria-selected={activeBatch === batch.batch_number}
                    onClick={() => {
                      setActiveBatch(batch.batch_number);
                      setIsBatchMenuOpen(false);
                    }}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm ${
                      activeBatch === batch.batch_number
                        ? "bg-sky-50 font-semibold text-sky-800"
                        : "text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    Batch {batch.batch_number}{batch.is_active ? " · Active" : ""}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </header>

      {(batchError || applicantsError || actionError) && (
        <div className="mb-4 space-y-2">
          {[batchError, applicantsError, actionError].filter(Boolean).map((error) => (
            <p key={error} role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          ))}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 px-4 py-4 lg:flex-row lg:items-center lg:justify-between sm:px-6">
          <div className="flex gap-1 overflow-x-auto">
            {statusTabs.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setActiveStatus(status)}
                className={`shrink-0 rounded-lg px-3 py-2 text-sm transition ${
                  activeStatus === status
                    ? "bg-sky-100 font-medium text-sky-800"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
            <select
              value={selectedScholarship}
              onChange={(event) => setSelectedScholarship(event.target.value)}
              className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-sky-400 sm:w-auto"
              aria-label="Filter by scholarship"
            >
              {scholarshipOptions.map((scholarship) => (
                <option key={scholarship} value={scholarship}>
                  {scholarship}
                </option>
              ))}
            </select>
            <label className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-slate-200 px-3 text-slate-400 focus-within:border-sky-400 sm:w-64">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search applicant..."
                className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                aria-label="Search applicants"
              />
            </label>
            <button
              type="button"
              onClick={() => void loadApplicants()}
              disabled={isLoading}
              aria-label="Refresh interview applicants"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
            >
              <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600">
              <tr>
                <th className="px-5 py-3.5 font-medium sm:px-6">Applicant</th>
                <th className="px-5 py-3.5 font-medium sm:px-6">Scholarship</th>
                <th className="px-5 py-3.5 font-medium sm:px-6">Status</th>
                <th className="px-5 py-3.5 text-right font-medium sm:px-6">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredApplicants.map((applicant) => {
                const action = nextAction(applicant.status);
                return (
                  <tr
                    key={applicant.id}
                    className="border-t border-slate-100 transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4 sm:px-6">
                      <p className="font-medium text-slate-900">{applicant.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {applicant.program} · {applicant.institution} — {applicant.major} · Batch {applicant.batch}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-600 sm:px-6">
                      {applicant.scholarship}
                    </td>
                    <td className="px-5 py-4 sm:px-6">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle(applicant.status)}`}>
                        {applicant.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right sm:px-6">
                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedApplicant(applicant)}
                          className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800"
                        >
                          Lihat Data Diri
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateStatus(applicant)}
                          disabled={updatingApplicantId === applicant.id}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-800 transition hover:bg-sky-200 disabled:cursor-wait disabled:opacity-60"
                        >
                          {applicant.status === "Waitlisted" ? <CalendarDays size={13} /> : null}
                          {updatingApplicantId === applicant.id ? "Menyimpan..." : action.label}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {isLoading && filteredApplicants.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center text-slate-500">
                    Memuat data interview...
                  </td>
                </tr>
              )}
              {!isLoading && filteredApplicants.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-16 text-center text-slate-500">
                    {applicantsError
                      ? "Data interview belum dapat dimuat."
                      : "Tidak ada applicant yang cocok dengan filter."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500 sm:px-6">
          Menampilkan {filteredApplicants.length} applicant
        </footer>
      </section>

      {selectedApplicant && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-2 backdrop-blur-[2px] sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedApplicant(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="applicant-detail-title"
            className="flex max-h-[96dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[88vh]"
          >
            <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
              <div>
                <p className="text-xs font-medium text-sky-700">Applicant Profile</p>
                <h2 id="applicant-detail-title" className="mt-1 text-xl font-semibold text-slate-950">
                  {selectedApplicant.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"
                aria-label="Tutup detail applicant"
              >
                <X size={20} />
              </button>
            </header>
            <dl className="grid grid-cols-1 gap-4 overflow-y-auto px-4 py-4 text-sm sm:grid-cols-2 sm:px-6 sm:py-5">
              {[
                ["Batch", `Batch ${selectedApplicant.batch}`],
                ["Program Beasiswa", selectedApplicant.profile.pendaftaran],
                ["Timestamp", selectedApplicant.profile.timestamp],
                ["Nama Lengkap", selectedApplicant.profile.nama_lengkap],
                ["Email Address", selectedApplicant.profile.email_aktif],
                ["Nomor WhatsApp", selectedApplicant.profile.nomor_whatsapp],
                ["Tempat Lahir", selectedApplicant.profile.tempat_lahir],
                ["Tanggal Lahir", selectedApplicant.profile.tanggal_lahir],
                ["Jenis Kelamin", selectedApplicant.profile.jenis_kelamin],
                ["Alamat Sesuai KTP", selectedApplicant.profile.alamat_ktp],
                ["Alamat Domisili", selectedApplicant.profile.domisili],
                ["Pendidikan Terakhir", selectedApplicant.profile.jenjang_pendidikan],
                ["Jurusan/Program Studi Pendidikan Terakhir", selectedApplicant.profile.prodi],
                ["Status Pendidikan Terakhir", selectedApplicant.profile.status_pendidikan],
                ["Institusi Pendidikan Terakhir", selectedApplicant.profile.instansi_pendidikan_akhir],
                ["Asal Instansi", selectedApplicant.profile.asal_instansi],
                ["Esai Motivasi", selectedApplicant.profile.esai_motivasi],
                ["Status Screening", selectedApplicant.status],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs text-slate-500">{label}</dt>
                  <dd className="mt-1 break-words font-medium text-slate-800">
                    {value || "Belum diisi"}
                  </dd>
                </div>
              ))}
              <div>
                <dt className="text-xs text-slate-500">Curriculum Vitae (CV)</dt>
                <dd className="mt-1 break-words font-medium text-slate-800">
                  <ApplicantCvPreview
                    applicantId={selectedApplicant.profile.id}
                    cvFilename={selectedApplicant.profile.cv_filename}
                    legacyLink={selectedApplicant.profile.link_cv}
                  />
                </dd>
              </div>
            </dl>
            <footer className="flex justify-end border-t border-slate-100 px-4 py-3 sm:px-6 sm:py-4">
              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
                className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200"
              >
                Tutup
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
