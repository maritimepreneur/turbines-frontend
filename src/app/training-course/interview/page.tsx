"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import {
  CalendarDays,
  ChevronDown,
  Mail,
  MessageCircle,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import {
  formatApplicantNotificationReport,
  getTrainingCourseApplicants,
  scheduleTrainingCourseInterview,
  updateTrainingCourseApplicantStatus,
  type ApplicantNotificationReport,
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

function formatInterviewDateTime(value: string | null | undefined) {
  if (!value) return "Belum dijadwalkan";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  })} WIB`;
}

function getInterviewMessage(applicant: Applicant) {
  return [
    `Halo ${applicant.name},`,
    "",
    "Berikut detail interview Training Course Turbines:",
    `Program: ${applicant.profile.pendaftaran || applicant.scholarship}`,
    `Batch: ${applicant.batch}`,
    `Tanggal & waktu: ${formatInterviewDateTime(applicant.profile.interview_datetime)}`,
    `Pewawancara: ${applicant.profile.interviewer_name || "Belum ditentukan"}`,
    "",
    "Silakan cek atau login kembali ke akun Turbines Anda untuk informasi lebih lanjut.",
  ].join("\n");
}

function getWhatsAppChatUrl(phone: string, message: string) {
  let number = phone.replace(/\D/g, "");
  if (number.startsWith("00")) {
    number = number.slice(2);
  } else if (number.startsWith("0")) {
    number = `62${number.slice(1)}`;
  } else if (!number.startsWith("62") && !phone.trim().startsWith("+")) {
    number = `62${number}`;
  }

  if (!/^[1-9]\d{7,14}$/.test(number)) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

function getGmailComposeUrl(email: string, subject: string, message: string) {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    to: email,
    su: subject,
    body: message,
  });
  return `https://mail.google.com/mail/?${params.toString()}`;
}

function toLocalDateTimeInput(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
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
  const [scheduleApplicant, setScheduleApplicant] = useState<Applicant | null>(null);
  const [interviewDateTime, setInterviewDateTime] = useState("");
  const [interviewerName, setInterviewerName] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [updatingApplicantId, setUpdatingApplicantId] = useState<number | null>(null);
  const [applicantsError, setApplicantsError] = useState("");
  const [batchError, setBatchError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [isNotificationNoticeWarning, setIsNotificationNoticeWarning] = useState(false);

  const showNotificationReport = (
    report: ApplicantNotificationReport | undefined,
  ) => {
    const notice = formatApplicantNotificationReport(report);
    setActionNotice(notice);
    setIsNotificationNoticeWarning(
      Boolean(
        report &&
          (report.email.status !== "sent" ||
            report.whatsapp.status !== "sent"),
      ),
    );
  };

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
      console.warn("Unable to load training batches:", error);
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
    if (applicant.status === "Waitlisted") {
      setScheduleApplicant(applicant);
      setInterviewDateTime(
        toLocalDateTimeInput(applicant.profile.interview_datetime),
      );
      setInterviewerName(applicant.profile.interviewer_name ?? "");
      setActionError("");
      setActionNotice("");
      return;
    }

    const action = nextAction(applicant.status);
    setUpdatingApplicantId(applicant.id);
    setActionError("");
    setActionNotice("");
    try {
      const notificationReport = await updateTrainingCourseApplicantStatus(
        applicant.id,
        action.nextStatus,
      );
      showNotificationReport(notificationReport);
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

  const saveInterviewSchedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!scheduleApplicant) return;

    const selectedDate = new Date(interviewDateTime);
    if (Number.isNaN(selectedDate.getTime())) {
      setActionError("Masukkan tanggal dan waktu interview yang valid.");
      return;
    }

    setUpdatingApplicantId(scheduleApplicant.id);
    setActionError("");
    setActionNotice("");
    try {
      const updateResult = await scheduleTrainingCourseInterview(
        scheduleApplicant.id,
        {
          interview_datetime: selectedDate.toISOString(),
          interviewer_name: interviewerName.trim(),
        },
      );
      const updatedApplicant = mapApplicant(updateResult.applicant);
      if (!updatedApplicant) {
        throw new Error("Data applicant tidak valid setelah jadwal disimpan.");
      }
      showNotificationReport(updateResult.notifications);
      setApplicants((current) =>
        current.map((applicant) =>
          applicant.id === updatedApplicant.id ? updatedApplicant : applicant,
        ),
      );
      setScheduleApplicant(null);
      setInterviewDateTime("");
      setInterviewerName("");
    } catch (error) {
      console.error("Error saving scholarship interview schedule:", error);
      setActionError(
        getErrorMessage(error, "Gagal menyimpan jadwal interview."),
      );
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

      {(batchError || applicantsError || actionError || actionNotice) && (
        <div className="mb-4 space-y-2">
          {[batchError, applicantsError, actionError].filter(Boolean).map((error) => (
            <p key={error} role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {error}
            </p>
          ))}
          {actionNotice && (
            <p
              role="status"
              className={`rounded-lg px-3 py-2 text-sm ${
                isNotificationNoticeWarning
                  ? "bg-amber-50 text-amber-800"
                  : "bg-emerald-50 text-emerald-800"
              }`}
            >
              {actionNotice}
              {isNotificationNoticeWarning && (
                <span className="mt-1 block">
                  Untuk mengirim sekarang, gunakan tombol Email atau WhatsApp di
                  baris peserta. Pendaftar harus menyetujui notifikasi WhatsApp.
                </span>
              )}
            </p>
          )}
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
                const interviewMessage = getInterviewMessage(applicant);
                const hasInterviewDetails = Boolean(
                  applicant.profile.interview_datetime &&
                    applicant.profile.interviewer_name,
                );
                const emailUrl =
                  hasInterviewDetails && applicant.email.trim()
                    ? getGmailComposeUrl(
                        applicant.email,
                        `Detail Interview Training Course - Batch ${applicant.batch}`,
                        interviewMessage,
                      )
                    : null;
                const whatsappUrl =
                  hasInterviewDetails &&
                  applicant.profile.whatsapp_notifications_opt_in
                    ? getWhatsAppChatUrl(applicant.phone, interviewMessage)
                    : null;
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
                      {applicant.status === "Shortlisted" && (
                        <p className="mt-1 text-xs text-slate-600">
                          {formatInterviewDateTime(applicant.profile.interview_datetime)}
                          {applicant.profile.interviewer_name
                            ? ` · ${applicant.profile.interviewer_name}`
                            : ""}
                        </p>
                      )}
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
                        {emailUrl ? (
                          <a
                            href={emailUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Buka draft email interview untuk ${applicant.name}`}
                            title="Buka draft email"
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-sky-300 hover:bg-sky-50"
                          >
                            <Mail size={14} />
                            Email
                          </a>
                        ) : (
                          <span
                            title={
                              hasInterviewDetails
                                ? "Email pendaftar belum tersedia"
                                : "Atur jadwal interview terlebih dahulu"
                            }
                            className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-400"
                          >
                            <Mail size={14} />
                            Email
                          </span>
                        )}
                        {whatsappUrl ? (
                          <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Buka chat WhatsApp interview untuk ${applicant.name}`}
                            title="Buka WhatsApp dengan pesan interview"
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                          >
                            <MessageCircle size={14} />
                            WhatsApp
                          </a>
                        ) : (
                          <span
                            title={
                              !hasInterviewDetails
                                ? "Atur jadwal interview terlebih dahulu"
                                : "Pendaftar belum menyetujui notifikasi WhatsApp atau nomornya tidak valid"
                            }
                            className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-400"
                          >
                            <MessageCircle size={14} />
                            WhatsApp
                          </span>
                        )}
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
                ["Jadwal Interview", formatInterviewDateTime(selectedApplicant.profile.interview_datetime)],
                ["Pewawancara", selectedApplicant.profile.interviewer_name],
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
            <section className="border-t border-slate-100 bg-slate-50 px-4 py-4 sm:px-6">
              <h3 className="text-sm font-semibold text-slate-900">
                Kirim detail interview
              </h3>
              {selectedApplicant.profile.interview_datetime &&
              selectedApplicant.profile.interviewer_name ? (
                <>
                  <p className="mt-1 text-xs text-slate-600">
                    Pesan sudah diisi dengan jadwal dan nama pewawancara. Admin
                    tinggal menekan tombol Kirim di aplikasi yang terbuka.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedApplicant.email ? (
                      <a
                        href={getGmailComposeUrl(
                          selectedApplicant.email,
                          `Detail Interview Training Course - Batch ${selectedApplicant.batch}`,
                          getInterviewMessage(selectedApplicant),
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:border-sky-300 hover:bg-sky-50"
                      >
                        <Mail size={16} />
                        Buka Gmail
                      </a>
                    ) : (
                      <span className="text-sm text-slate-500">
                        Email pendaftar belum tersedia.
                      </span>
                    )}
                    {getWhatsAppChatUrl(
                      selectedApplicant.phone,
                      getInterviewMessage(selectedApplicant),
                    ) ? (
                      <a
                        href={
                          getWhatsAppChatUrl(
                            selectedApplicant.phone,
                            getInterviewMessage(selectedApplicant),
                          ) ?? undefined
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800"
                      >
                        <MessageCircle size={16} />
                        Buka WhatsApp
                      </a>
                    ) : (
                      <span className="text-sm text-slate-500">
                        Nomor WhatsApp belum valid.
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <p className="mt-1 text-xs text-slate-600">
                  Atur tanggal interview dan pewawancara terlebih dahulu agar
                  pesan siap dikirim.
                </p>
              )}
            </section>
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

      {scheduleApplicant && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-3 backdrop-blur-[2px] sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget && updatingApplicantId !== scheduleApplicant.id) {
              setScheduleApplicant(null);
              setActionError("");
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-interview-title"
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-6">
              <div>
                <p className="text-xs font-medium text-sky-700">Interview Screening</p>
                <h2 id="schedule-interview-title" className="mt-1 text-lg font-semibold text-slate-950">
                  Jadwalkan interview
                </h2>
                <p className="mt-1 text-sm text-slate-500">{scheduleApplicant.name}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setScheduleApplicant(null);
                  setActionError("");
                  setActionNotice("");
                }}
                disabled={updatingApplicantId === scheduleApplicant.id}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                aria-label="Tutup form jadwal interview"
              >
                <X size={20} />
              </button>
            </header>
            <form onSubmit={(event) => void saveInterviewSchedule(event)} className="space-y-4 px-4 py-5 sm:px-6">
              {actionError && (
                <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {actionError}
                </p>
              )}
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  Tanggal dan waktu interview
                </span>
                <input
                  type="datetime-local"
                  required
                  value={interviewDateTime}
                  onChange={(event) => setInterviewDateTime(event.target.value)}
                  disabled={updatingApplicantId === scheduleApplicant.id}
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-800 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-50"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  Nama pewawancara
                </span>
                <input
                  type="text"
                  required
                  minLength={1}
                  value={interviewerName}
                  onChange={(event) => setInterviewerName(event.target.value)}
                  disabled={updatingApplicantId === scheduleApplicant.id}
                  placeholder="Masukkan nama pewawancara"
                  className="h-11 w-full rounded-lg border border-slate-200 px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-50"
                />
              </label>
              <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setScheduleApplicant(null);
                    setActionError("");
                    setActionNotice("");
                  }}
                  disabled={updatingApplicantId === scheduleApplicant.id}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={
                    updatingApplicantId === scheduleApplicant.id ||
                    !interviewDateTime ||
                    !interviewerName.trim()
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-wait disabled:opacity-60"
                >
                  <CalendarDays size={16} />
                  {updatingApplicantId === scheduleApplicant.id ? "Menyimpan..." : "Simpan & shortlist"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
