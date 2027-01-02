"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import axios from "axios";
import {
  Award,
  CalendarDays,
  ChevronDown,
  GraduationCap,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  createTrainingBatch,
  deleteTrainingBatch,
  getTrainingBatches,
  type TrainingBatch,
} from "@/services/trainingBatchService";
import {
  formatApplicantNotificationReport,
  deleteTrainingCourseApplicant,
  getFailedApplicantEmails,
  getTrainingCourseApplicants,
  resendFailedApplicantEmail,
  updateTrainingCourseApplicant,
  updateTrainingCourseApplicantStatus,
  type FailedApplicantEmail,
  type FormDataApplicant,
} from "@/services/trainingCourseApplicantService";
import {
  formatDateRange,
  getScholarships,
  type Scholarship,
} from "@/services/scholarshipService";
import {
  getTrainingPrograms,
  type TrainingProgram,
} from "@/services/trainingProgramService";
import { useGoogleFormResponses } from "@/hooks/useGoogleFormResponses";
import ApplicantCvPreview from "@/components/training-course/ApplicantCvPreview";
import ScholarshipApplicantDashboard from "@/components/training-course/ScholarshipApplicantDashboard";
import { useAuth } from "@/contexts/AuthContext";

type Applicant = {
  id: number;
  batch: number;
  initials: string;
  name: string;
  contact: string;
  program: string;
  institution: string;
  major: string;
  interviewDateTime: string | null;
  profile: FormDataApplicant;
  stage:
    | "Scheduled"
    | "Eligible"
    | "Invited"
    | "Registered"
    | "Ineligible"
    | "On reviewed"
    | "Done";
};

const actionOptions = [
  { value: "Invited", label: "Invited" },
  { value: "Registered", label: "Registered" },
  { value: "Done", label: "Done" },
] as const;

type PipelineStatus = (typeof actionOptions)[number]["value"];

type RecipientEditForm = {
  batch_number: string;
  nama_lengkap: string;
  email_aktif: string;
  nomor_whatsapp: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  jenis_kelamin: string;
  alamat_ktp: string;
  domisili: string;
  jenjang_pendidikan: string;
  pendaftaran: string;
  instansi_pendidikan_akhir: string;
  prodi: string;
  status_pendidikan: string;
  asal_instansi: string;
  esai_motivasi: string;
};

type ProgramPeriodOption = {
  name: string;
  batchLabel: string | null;
  startDate: string | null;
  endDate: string | null;
};

function findProgramPeriod(
  options: ProgramPeriodOption[],
  programName: string,
  batchNumber: number,
): ProgramPeriodOption | null {
  const normalizedName = programName.trim().toLowerCase();
  const batchLabel = `batch ${batchNumber}`.toLowerCase();
  const matchingPrograms = options.filter(
    (option) => option.name.trim().toLowerCase() === normalizedName,
  );
  return (
    matchingPrograms.find(
      (option) => option.batchLabel?.trim().toLowerCase() === batchLabel,
    ) ??
    matchingPrograms[0] ??
    null
  );
}

function normalizeProgram(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "Belum ditentukan";
  const normalized = trimmed.toLowerCase();
  if (normalized.includes("foundation") && normalized.includes("spec")) return trimmed;
  if (normalized.includes("foundation")) return "Foundation";
  if (normalized.includes("specialization")) return "Specialization";
  if (normalized.includes("executive")) return "Executive";
  return trimmed;
}

function normalizeStage(status: string, selectionStatus?: string | null): Applicant["stage"] {
  const normalized = status.trim().toLowerCase();
  if (normalized === "invited") return "Invited";
  if (normalized === "scheduled") return "Scheduled";
  if (normalized === "registered") return "Registered";
  if (normalized === "eligible") return "Eligible";
  if (normalized === "needs review") return "On reviewed";
  if (normalized === "done") return "Done";
  if (normalized === "ineligible" || selectionStatus?.toLowerCase() === "ineligible") {
    return "Ineligible";
  }
  if (selectionStatus?.toLowerCase() === "eligible") return "Eligible";
  return "Registered";
}

function mapFormDataApplicant(record: FormDataApplicant): Applicant {
  const nameParts = record.nama_lengkap.trim().split(/\s+/).filter(Boolean);
  return {
    id: record.id,
    batch: record.batch_number,
    initials: nameParts.slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
    name: record.nama_lengkap,
    contact: record.nomor_whatsapp,
    program: normalizeProgram(record.pendaftaran),
    institution: record.instansi_pendidikan_akhir,
    major: record.prodi,
    interviewDateTime: record.interview_datetime ?? null,
    profile: record,
    stage: normalizeStage(record.status, record.selection_status),
  };
}

const programFilters = [
  "All Programs",
  "Foundation",
  "Specialization",
  "Executive",
];

const shortcuts = [
  {
    eyebrow: "Grants & Intake",
    title: "Scholarship Recipients",
    detail: "Active scholarship recipients",
    href: "/training-course/scholarships",
    icon: GraduationCap,
    iconClass: "bg-sky-100 text-sky-700",
    detailClass: "text-orange-700",
    opensRecipients: true,
  },
  {
    eyebrow: "Scheduling",
    title: "Interview",
    detail: "Interview screening queue",
    href: "/training-course/interview",
    icon: CalendarDays,
    iconClass: "bg-sky-100 text-sky-700",
    detailClass: "text-blue-700",
    opensRecipients: false,
  },
  {
    eyebrow: "Grants & Quotas",
    title: "Scholarship Types",
    detail: "Review scholarship tiers",
    href: "/training-course/scholarships-type",
    icon: Award,
    iconClass: "bg-emerald-100 text-emerald-700",
    detailClass: "text-emerald-700",
    opensRecipients: false,
  },
  {
    eyebrow: "External Sync",
    title: "Gform",
    href: "/training-course/gform",
    icon: Link2,
    iconClass: "bg-amber-100 text-amber-700",
    detailClass: "text-blue-700",
    opensRecipients: false,
    showsGoogleFormResponses: true,
  },
];

function stageStyle(stage: Applicant["stage"]) {
  switch (stage) {
    case "Scheduled":
      return "bg-sky-100 text-sky-800";
    case "Eligible":
      return "bg-emerald-100 text-emerald-800";
    case "Invited":
      return "bg-amber-100 text-amber-800";
    case "Registered":
      return "bg-slate-100 text-slate-700";
    case "Ineligible":
      return "bg-rose-100 text-rose-800";
    case "On reviewed":
      return "bg-violet-100 text-violet-800";
    case "Done":
      return "bg-emerald-100 text-emerald-800";
  }
}

export default function TrainingCourseDashboard() {
  const { user } = useAuth();

  if (user?.role.toUpperCase() === "SCHOLARSHIP_APPLICANT") {
    return <ScholarshipApplicantDashboard />;
  }

  return <TrainingCourseAdminDashboard canResendEmail={user?.role.toUpperCase() === "ADMIN"} />;
}

function TrainingCourseAdminDashboard({ canResendEmail }: { canResendEmail: boolean }) {
  const googleFormResponses = useGoogleFormResponses();
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [failedApplicantEmails, setFailedApplicantEmails] = useState<FailedApplicantEmail[]>([]);
  const [emailFailuresError, setEmailFailuresError] = useState("");
  const [resendingEmailLogId, setResendingEmailLogId] = useState<number | null>(null);
  const [batches, setBatches] = useState<TrainingBatch[]>([]);
  const [batchError, setBatchError] = useState("");
  const [isCreatingBatch, setIsCreatingBatch] = useState(false);
  const [deletingBatchId, setDeletingBatchId] = useState<number | null>(null);
  const [batchToDelete, setBatchToDelete] = useState<TrainingBatch | null>(null);
  const [batchDeleteError, setBatchDeleteError] = useState("");
  const [applicantToDelete, setApplicantToDelete] = useState<Pick<Applicant, "id" | "name"> | null>(null);
  const [deletingApplicantId, setDeletingApplicantId] = useState<number | null>(null);
  const [applicantDeleteError, setApplicantDeleteError] = useState("");
  const [isApplicantsLoading, setIsApplicantsLoading] = useState(true);
  const [applicantsError, setApplicantsError] = useState("");
  const [statusError, setStatusError] = useState("");
  const [statusNotice, setStatusNotice] = useState("");
  const [isStatusNoticeWarning, setIsStatusNoticeWarning] = useState(false);
  const [savingApplicantId, setSavingApplicantId] = useState<number | null>(null);
  const [activeProgram, setActiveProgram] = useState("All Programs");
  const [activeBatch, setActiveBatch] = useState<number | "All Batches">("All Batches");
  const [isBatchMenuOpen, setIsBatchMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [isAllApplicantsOpen, setIsAllApplicantsOpen] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);
  const [allApplicantsSearch, setAllApplicantsSearch] = useState("");
  const [allApplicantsProgram, setAllApplicantsProgram] = useState("All Programs");
  const [isRecipientsOpen, setIsRecipientsOpen] = useState(false);
  const [recipientsSearch, setRecipientsSearch] = useState("");
  const [applicantToEdit, setApplicantToEdit] = useState<Applicant | null>(null);
  const [recipientEditForm, setRecipientEditForm] = useState<RecipientEditForm>({
    batch_number: "",
    nama_lengkap: "",
    email_aktif: "",
    nomor_whatsapp: "",
    tempat_lahir: "",
    tanggal_lahir: "",
    jenis_kelamin: "",
    alamat_ktp: "",
    domisili: "",
    jenjang_pendidikan: "",
    pendaftaran: "",
    instansi_pendidikan_akhir: "",
    prodi: "",
    status_pendidikan: "",
    asal_instansi: "",
    esai_motivasi: "",
  });
  const [savingEditedApplicantId, setSavingEditedApplicantId] = useState<number | null>(
    null,
  );
  const [recipientEditError, setRecipientEditError] = useState("");
  const [recipientEditNotice, setRecipientEditNotice] = useState("");
  const [programPeriodOptions, setProgramPeriodOptions] = useState<
    ProgramPeriodOption[]
  >([]);
  const [areProgramPeriodsLoaded, setAreProgramPeriodsLoaded] = useState(false);
  const [isLoadingProgramPeriods, setIsLoadingProgramPeriods] = useState(false);
  const [programPeriodError, setProgramPeriodError] = useState("");

  const fetchApplicants = useCallback(async () => {
    setIsApplicantsLoading(true);
    setApplicantsError("");
    try {
      const records = await getTrainingCourseApplicants();
      setApplicants(records.map(mapFormDataApplicant));
      if (canResendEmail) {
        setEmailFailuresError("");
        try {
          setFailedApplicantEmails(await getFailedApplicantEmails());
        } catch (emailError) {
          console.error("Error fetching failed Foundation emails:", emailError);
          setEmailFailuresError(
            axios.isAxiosError<{ message?: string }>(emailError)
              ? emailError.response?.data?.message || "Gagal memuat email Foundation yang gagal."
              : emailError instanceof Error
                ? emailError.message
                : "Gagal memuat email Foundation yang gagal.",
          );
        }
      }
    } catch (error) {
      console.error("Error fetching dashboard applicants:", error);
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || "Gagal memuat applicant dari database."
        : error instanceof Error
          ? error.message
          : "Gagal memuat applicant dari database.";
      setApplicantsError(message);
    } finally {
      setIsApplicantsLoading(false);
    }
  }, [canResendEmail]);

  useEffect(() => {
    void fetchApplicants();
  }, [fetchApplicants]);

  const fetchBatches = useCallback(async () => {
    setBatchError("");
    try {
      const loadedBatches = await getTrainingBatches();
      setBatches(loadedBatches);
      setActiveBatch((current) => {
        if (typeof current === "number" && loadedBatches.some((batch) => batch.batch_number === current)) {
          return current;
        }
        return (
          loadedBatches.find((batch) => batch.is_active)?.batch_number ??
          loadedBatches[loadedBatches.length - 1]?.batch_number ??
          "All Batches"
        );
      });
    } catch (error) {
      console.warn("Unable to fetch training batches:", error);
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message ||
          (error.response?.status === 404 || error.message === "Network Error"
            ? "Endpoint /api/training-batches belum tersedia di backend saat ini."
            : `Gagal memuat daftar batch${error.response?.status ? ` (${error.response.status})` : ""}.`)
        : error instanceof Error
          ? error.message
          : "Gagal memuat daftar batch.";
      setBatchError(message);
    }
  }, []);

  useEffect(() => {
    void fetchBatches();
  }, [fetchBatches]);

  const createBatch = async () => {
    setIsCreatingBatch(true);
    setBatchError("");
    try {
      const created = await createTrainingBatch();
      setBatches((current) =>
        [...current.map((batch) => ({ ...batch, is_active: false })), created].sort(
          (left, right) => left.batch_number - right.batch_number,
        ),
      );
      setActiveBatch(created.batch_number);
      setIsBatchMenuOpen(false);
      await fetchApplicants();
      void fetchBatches();
    } catch (error) {
      console.error("Error creating training batch:", error);
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message ||
          `Gagal menambahkan batch${error.response?.status ? ` (${error.response.status})` : ""}.`
        : error instanceof Error
          ? error.message
          : "Gagal menambahkan batch.";
      setBatchError(message);
    } finally {
      setIsCreatingBatch(false);
    }
  };

  const removeBatch = async () => {
    if (!batchToDelete) return;
    const batch = batchToDelete;
    setDeletingBatchId(batch.id);
    setBatchDeleteError("");
    try {
      await deleteTrainingBatch(batch.id);
      const remainingBatches = batches.filter((item) => item.id !== batch.id);
      setBatches(remainingBatches);
      setActiveBatch((current) => {
        if (current !== batch.batch_number) return current;
        return (
          remainingBatches.find((item) => item.is_active)?.batch_number ??
          remainingBatches[remainingBatches.length - 1]?.batch_number ??
          "All Batches"
        );
      });
      await fetchApplicants();
      void fetchBatches();
      setBatchToDelete(null);
    } catch (error) {
      console.error("Error deleting training batch:", error);
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message ||
          `Gagal menghapus batch${error.response?.status ? ` (${error.response.status})` : ""}.`
        : error instanceof Error
          ? error.message
          : "Gagal menghapus batch.";
      setBatchDeleteError(message);
    } finally {
      setDeletingBatchId(null);
    }
  };

  const removeApplicant = async () => {
    if (!applicantToDelete) return;
    const applicant = applicantToDelete;
    setDeletingApplicantId(applicant.id);
    setApplicantDeleteError("");
    try {
      await deleteTrainingCourseApplicant(applicant.id);
      setApplicants((current) => current.filter((item) => item.id !== applicant.id));
      setSelectedApplicant((current) => (current?.id === applicant.id ? null : current));
      setApplicantToDelete(null);
    } catch (error) {
      console.error("Error deleting applicant:", error);
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message ||
          `Gagal menghapus applicant${error.response?.status ? ` (${error.response.status})` : ""}.`
        : error instanceof Error
          ? error.message
          : "Gagal menghapus applicant.";
      setApplicantDeleteError(message);
    } finally {
      setDeletingApplicantId(null);
    }
  };

  const filteredApplicants = useMemo(() => {
    const query = search.trim().toLowerCase();
    return applicants.filter((applicant) => {
      const matchesBatch = activeBatch === "All Batches" || applicant.batch === activeBatch;
      const matchesProgram =
        activeProgram === "All Programs" || applicant.program === activeProgram;
      const matchesSearch =
        !query ||
        applicant.name.toLowerCase().includes(query) ||
        applicant.contact.toLowerCase().includes(query);
      return applicant.stage !== "Done" && matchesBatch && matchesProgram && matchesSearch;
    });
  }, [activeBatch, activeProgram, applicants, search]);
  const allApplicantsFiltered = useMemo(() => {
    const query = allApplicantsSearch.trim().toLowerCase();
    return applicants.filter((applicant) => {
      const matchesBatch = activeBatch === "All Batches" || applicant.batch === activeBatch;
      const matchesProgram =
        allApplicantsProgram === "All Programs" || applicant.program === allApplicantsProgram;
      const matchesSearch =
        !query ||
        applicant.name.toLowerCase().includes(query) ||
        applicant.contact.toLowerCase().includes(query);
      return applicant.stage !== "Done" && matchesBatch && matchesProgram && matchesSearch;
    });
  }, [activeBatch, allApplicantsProgram, allApplicantsSearch, applicants]);
  const activeApplicantsCount = applicants.filter((applicant) => applicant.stage !== "Done").length;
  const funnelApplicants = useMemo(
    () =>
      applicants.filter((applicant) => {
        const matchesBatch = activeBatch === "All Batches" || applicant.batch === activeBatch;
        const matchesProgram =
          activeProgram === "All Programs" || applicant.program === activeProgram;
        return matchesBatch && matchesProgram;
      }),
    [activeBatch, activeProgram, applicants],
  );
  const interviewQueue = useMemo(
    () =>
      funnelApplicants
        .filter((applicant) =>
          ["Invited", "Scheduled", "On reviewed"].includes(applicant.stage),
        )
        .map((applicant) => ({
          id: applicant.id,
          name: applicant.name,
          program: applicant.program,
          stage: applicant.stage,
          time: applicant.interviewDateTime
            ? new Date(applicant.interviewDateTime).toLocaleString("id-ID", {
                dateStyle: "medium",
                timeStyle: "short",
              })
            : "Unscheduled",
          action:
            applicant.stage === "Invited"
              ? "Waitlisted"
              : applicant.stage === "Scheduled"
                ? "Shortlisted"
                : "Needs Review",
        })),
    [funnelApplicants],
  );
  const scholarshipRecipients = useMemo(
    () =>
      applicants
        .filter((applicant) => applicant.stage === "Done")
        .map((applicant) => ({
          id: applicant.id,
          applicant,
          name: applicant.name,
          institution: applicant.institution || "-",
          major: applicant.major || "-",
          program: applicant.program,
          scholarship: applicant.profile.pendaftaran?.trim() || "Belum ditentukan",
          batch: applicant.batch,
        })),
    [applicants],
  );
  const funnelSteps = [
    { status: "Registered", label: "1. Registered", color: "bg-sky-700" },
    { status: "Eligible", label: "2. Eligible", color: "bg-emerald-700" },
    { status: "Scheduled", label: "3. Scheduled", color: "bg-sky-700" },
    { status: "Invited", label: "4. Invite Sent", color: "bg-amber-500" },
    { status: "On reviewed", label: "5. On reviewed", color: "bg-violet-600" },
  ].map((step) => ({
    ...step,
    count: funnelApplicants.filter((applicant) => applicant.stage === step.status).length,
  }));
  const maxFunnelCount = Math.max(1, ...funnelSteps.map((step) => step.count));

  const updateApplicantStatus = async (applicantId: number, status: PipelineStatus) => {
    setSavingApplicantId(applicantId);
    setStatusError("");
    setStatusNotice("");
    try {
      const report = await updateTrainingCourseApplicantStatus(applicantId, status);
      setStatusNotice(formatApplicantNotificationReport(report));
      setIsStatusNoticeWarning(
        Boolean(
          report &&
            (report.email.status !== "sent" &&
              report.email.status !== "not_required" ||
              report.whatsapp.status !== "sent"),
        ),
      );
      setApplicants((current) =>
        current.map((applicant) =>
          applicant.id === applicantId ? { ...applicant, stage: status } : applicant,
        ),
      );
      if (canResendEmail) {
        try {
          setFailedApplicantEmails(await getFailedApplicantEmails());
          setEmailFailuresError("");
        } catch (emailError) {
          console.error("Could not refresh failed Foundation emails:", emailError);
          setEmailFailuresError("Status tersimpan, tetapi daftar email gagal tidak dapat diperbarui.");
        }
      }
    } catch (error) {
      console.error("Error updating applicant pipeline status:", error);
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || "Status applicant gagal disimpan."
        : "Status applicant gagal disimpan.";
      setStatusError(message);
    } finally {
      setSavingApplicantId(null);
    }
  };

  const resendApplicantEmail = async (emailLog: FailedApplicantEmail) => {
    setResendingEmailLogId(emailLog.log_id);
    setStatusError("");
    setStatusNotice("");
    try {
      const result = await resendFailedApplicantEmail(
        emailLog.formdata_id,
        emailLog.event_type,
      );
      setStatusNotice(
        result === "sent"
          ? `Email ${emailLog.subject} berhasil dikirim ulang ke ${emailLog.recipient_email || "penerima"}.`
          : `Email ${emailLog.subject} masih gagal dikirim. Cek konfigurasi SMTP dan coba lagi.`,
      );
      setIsStatusNoticeWarning(result !== "sent");
      await fetchApplicants();
    } catch (error) {
      setStatusError(
        axios.isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message || "Gagal mengirim ulang email."
          : error instanceof Error
            ? error.message
            : "Gagal mengirim ulang email.",
      );
    } finally {
      setResendingEmailLogId(null);
    }
  };

  const loadProgramPeriodOptions = async () => {
    setIsLoadingProgramPeriods(true);
    setProgramPeriodError("");
    try {
      const [scholarships, programs] = await Promise.all([
        getScholarships(),
        getTrainingPrograms(),
      ]);
      const scholarshipPeriods: ProgramPeriodOption[] = scholarships.map(
        (scholarship: Scholarship) => ({
          name: scholarship.name,
          batchLabel: scholarship.batch_label,
          startDate: scholarship.date,
          endDate: scholarship.end_date,
        }),
      );
      const programPeriods: ProgramPeriodOption[] = programs.map(
        (program: TrainingProgram) => ({
          name: program.name,
          batchLabel: program.batch_label,
          startDate: program.start_date,
          endDate: program.end_date,
        }),
      );
      setProgramPeriodOptions([...scholarshipPeriods, ...programPeriods]);
      setAreProgramPeriodsLoaded(true);
    } catch (error) {
      console.error("Error loading program periods:", error);
      setProgramPeriodError(
        error instanceof Error
          ? error.message
          : "Periode program gagal dimuat.",
      );
    } finally {
      setIsLoadingProgramPeriods(false);
    }
  };

  const startEditingRecipient = (applicant: Applicant) => {
    const profile = applicant.profile;
    setRecipientEditForm({
      batch_number: String(profile.batch_number),
      nama_lengkap: profile.nama_lengkap,
      email_aktif: profile.email_aktif ?? "",
      nomor_whatsapp: profile.nomor_whatsapp,
      tempat_lahir: profile.tempat_lahir,
      tanggal_lahir: profile.tanggal_lahir ?? "",
      jenis_kelamin: profile.jenis_kelamin,
      alamat_ktp: profile.alamat_ktp,
      domisili: profile.domisili,
      jenjang_pendidikan: profile.jenjang_pendidikan ?? "",
      pendaftaran: profile.pendaftaran,
      instansi_pendidikan_akhir: profile.instansi_pendidikan_akhir,
      prodi: profile.prodi,
      status_pendidikan: profile.status_pendidikan,
      asal_instansi: profile.asal_instansi ?? "",
      esai_motivasi: profile.esai_motivasi ?? "",
    });
    setRecipientEditError("");
    setRecipientEditNotice("");
    setApplicantToEdit(applicant);
    if (!areProgramPeriodsLoaded && !isLoadingProgramPeriods) {
      void loadProgramPeriodOptions();
    }
  };

  const saveRecipientEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!applicantToEdit) return;

    const batchNumber = Number(recipientEditForm.batch_number);
    if (!Number.isInteger(batchNumber) || batchNumber < 1) {
      setRecipientEditError("Batch harus berupa angka lebih besar dari 0.");
      return;
    }

    setSavingEditedApplicantId(applicantToEdit.id);
    setRecipientEditError("");
    try {
      const updatedProfile = await updateTrainingCourseApplicant(
        applicantToEdit.id,
        {
          batch_number: batchNumber,
          nama_lengkap: recipientEditForm.nama_lengkap.trim(),
          nomor_whatsapp: recipientEditForm.nomor_whatsapp.trim(),
          tempat_lahir: recipientEditForm.tempat_lahir.trim(),
          tanggal_lahir: recipientEditForm.tanggal_lahir,
          jenis_kelamin: recipientEditForm.jenis_kelamin,
          alamat_ktp: recipientEditForm.alamat_ktp.trim(),
          alamat_lengkap: recipientEditForm.domisili.trim(),
          domisili: recipientEditForm.domisili.trim(),
          jenjang_pendidikan: recipientEditForm.jenjang_pendidikan.trim(),
          pendaftaran: recipientEditForm.pendaftaran.trim(),
          prodi: recipientEditForm.prodi.trim(),
          status_pendidikan: recipientEditForm.status_pendidikan.trim(),
          instansi_pendidikan_akhir:
            recipientEditForm.instansi_pendidikan_akhir.trim(),
          email_aktif: recipientEditForm.email_aktif.trim(),
          asal_instansi: recipientEditForm.asal_instansi.trim(),
          esai_motivasi: recipientEditForm.esai_motivasi.trim(),
        },
      );
      setApplicants((current) =>
        current.map((applicant) =>
          applicant.id === updatedProfile.id
            ? mapFormDataApplicant(updatedProfile)
            : applicant,
        ),
      );
      setApplicantToEdit(null);
      setRecipientEditNotice("Data penerima beasiswa berhasil diperbarui.");
    } catch (error) {
      console.error("Error updating scholarship recipient:", error);
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || "Data penerima gagal diperbarui."
        : error instanceof Error
          ? error.message
          : "Data penerima gagal diperbarui.";
      setRecipientEditError(message);
    } finally {
      setSavingEditedApplicantId(null);
    }
  };

  const selectedProgramPeriod = useMemo(() => {
    return findProgramPeriod(
      programPeriodOptions,
      recipientEditForm.pendaftaran,
      Number(recipientEditForm.batch_number),
    );
  }, [programPeriodOptions, recipientEditForm.batch_number, recipientEditForm.pendaftaran]);

  const getRecipientPeriodLabel = (programName: string, batchNumber: number) => {
    const period = findProgramPeriod(programPeriodOptions, programName, batchNumber);
    if (period) return formatDateRange(period.startDate, period.endDate);
    if (isLoadingProgramPeriods) return "Memuat...";
    if (programPeriodError) return "Gagal dimuat";
    return "Belum diatur";
  };

  const renderRecipientActions = (
    recipient: (typeof scholarshipRecipients)[number],
  ) => (
    <div className="grid grid-cols-3 gap-1.5">
      <button
        type="button"
        onClick={() => startEditingRecipient(recipient.applicant)}
        disabled={savingEditedApplicantId !== null}
        title="Edit data pendaftar"
        className="inline-flex min-w-0 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-1.5 py-1.5 text-[11px] font-medium text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-800 disabled:cursor-wait disabled:opacity-50"
      >
        <Pencil size={12} />
        Edit
      </button>
      <button
        type="button"
        onClick={() => setSelectedApplicant(recipient.applicant)}
        title="Lihat data diri"
        className="inline-flex min-w-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 px-1.5 py-1.5 text-[11px] font-medium text-sky-800 transition hover:bg-sky-100"
      >
        Detail
      </button>
      <button
        type="button"
        onClick={() => {
          setApplicantDeleteError("");
          setApplicantToDelete({ id: recipient.id, name: recipient.name });
        }}
        disabled={deletingApplicantId !== null}
        title="Hapus pendaftar"
        className="inline-flex min-w-0 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-1.5 py-1.5 text-[11px] font-medium text-rose-700 transition hover:bg-rose-100 disabled:cursor-wait disabled:opacity-50"
      >
        <Trash2 size={12} />
        Hapus
      </button>
    </div>
  );

  const renderActionControl = (applicant: Applicant) => (
    applicant.stage === "Done" ? (
      <span className="text-xs font-medium text-emerald-700">Active Recipient</span>
    ) : ["Invited", "Scheduled"].includes(applicant.stage) ? (
      <Link
        href="/training-course/interview"
        className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-sky-200 bg-sky-50 px-2 py-1.5 text-xs font-medium text-sky-800 transition hover:bg-sky-100"
      >
        <CalendarDays size={13} />
          Jadwal
      </Link>
    ) : (
      <select
        value={
          ["Ineligible", "On reviewed"].includes(applicant.stage)
            ? ""
            : applicant.stage
        }
        onChange={(event) => {
          const selected = actionOptions.find((option) => option.value === event.target.value);
          if (selected) void updateApplicantStatus(applicant.id, selected.value);
        }}
        disabled={savingApplicantId === applicant.id}
        aria-label={`Ubah status ${applicant.name}`}
        className="max-w-[150px] rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none transition hover:border-sky-300 focus:border-sky-400 disabled:cursor-wait disabled:opacity-60"
      >
        <option value="" disabled>
          {savingApplicantId === applicant.id ? "Menyimpan..." : "Pilih status"}
        </option>
        {actionOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    )
  );

  const filteredRecipients = useMemo(() => {
    const query = recipientsSearch.trim().toLowerCase();
    return scholarshipRecipients.filter((recipient) =>
      (activeBatch === "All Batches" || recipient.batch === activeBatch) &&
      [
          recipient.name,
          recipient.institution,
          recipient.major,
          recipient.program,
          recipient.scholarship,
          `Batch ${recipient.batch}`,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query),
    );
  }, [activeBatch, recipientsSearch, scholarshipRecipients]);

  useEffect(() => {
    if (
      !isAllApplicantsOpen &&
      !isRecipientsOpen &&
      !selectedApplicant &&
      !batchToDelete &&
      !applicantToDelete
    ) return;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (applicantToDelete) {
          if (deletingApplicantId === null) {
            setApplicantToDelete(null);
            setApplicantDeleteError("");
          }
          return;
        }
        if (batchToDelete) {
          if (deletingBatchId === null) {
            setBatchToDelete(null);
            setBatchDeleteError("");
          }
          return;
        }
        setIsAllApplicantsOpen(false);
        setIsRecipientsOpen(false);
        setSelectedApplicant(null);
      }
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    applicantToDelete,
    batchToDelete,
    deletingApplicantId,
    deletingBatchId,
    isAllApplicantsOpen,
    isRecipientsOpen,
    selectedApplicant,
  ]);

  return (
    <div className="min-h-screen min-w-0 bg-[#f5f8fe] text-slate-900">
      <header className="flex min-w-0 flex-col gap-4 rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-7 sm:py-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 text-sm text-slate-500">
            <span className="rounded-full bg-sky-100 px-3 py-1 font-medium text-sky-800">
              Active Intake
            </span>
            <span>Training Course / Dashboard</span>
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Training Admissions Command Center
          </h1>
        </div>

        <div className="flex w-full flex-col items-stretch gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:self-center">
          <div className="relative w-full sm:w-auto">
            <div className="flex max-w-full items-center overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs shadow-sm sm:w-auto sm:text-sm">
              <button
                type="button"
                onClick={() => {
                  setActiveBatch("All Batches");
                  setIsBatchMenuOpen(false);
                }}
                className={`shrink-0 rounded-md px-2 py-1.5 transition sm:px-2.5 ${
                  activeBatch === "All Batches"
                    ? "bg-sky-100 font-semibold text-sky-800"
                    : "text-slate-600 hover:bg-white"
                }`}
              >
                All Batches
              </button>
              {batches.slice(-2).map((batch) => (
                <button
                  key={batch.id}
                  type="button"
                  onClick={() => {
                    setActiveBatch(batch.batch_number);
                    setIsBatchMenuOpen(false);
                  }}
                  className={`shrink-0 rounded-md px-2 py-1.5 transition sm:px-2.5 ${
                    activeBatch === batch.batch_number
                      ? "bg-sky-100 font-semibold text-sky-800"
                      : "text-slate-600 hover:bg-white"
                  }`}
                >
                  Batch {batch.batch_number}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setIsBatchMenuOpen((open) => !open)}
                aria-label="Show all batches"
                aria-expanded={isBatchMenuOpen}
                className="shrink-0 rounded-md p-1.5 text-slate-500 transition hover:bg-white hover:text-slate-800"
              >
                <ChevronDown size={16} className={`transition-transform ${isBatchMenuOpen ? "rotate-180" : ""}`} />
              </button>
            </div>

            {isBatchMenuOpen && (
              <div
                role="group"
                aria-label="Manage training batches"
                className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
              >
                <p className="px-2.5 pb-2 pt-1 text-xs font-medium text-slate-500">
                  Current &amp; past batches
                </p>
                <button
                  type="button"
                  aria-pressed={activeBatch === "All Batches"}
                  onClick={() => {
                    setActiveBatch("All Batches");
                    setIsBatchMenuOpen(false);
                  }}
                  className={`mb-1 w-full rounded-lg px-2.5 py-2 text-left text-sm transition ${
                    activeBatch === "All Batches"
                      ? "bg-sky-50 font-semibold text-sky-800"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  All Batches
                </button>
                <div className="max-h-64 space-y-0.5 overflow-y-auto">
                  {batches.map((batch) => (
                    <div key={batch.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-pressed={activeBatch === batch.batch_number}
                        onClick={() => {
                          setActiveBatch(batch.batch_number);
                          setIsBatchMenuOpen(false);
                        }}
                        className={`min-w-0 flex-1 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                          activeBatch === batch.batch_number
                            ? "bg-sky-50 font-semibold text-sky-800"
                            : "text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        Batch {batch.batch_number}{batch.is_active ? " · Active" : ""}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBatchDeleteError("");
                          setBatchToDelete(batch);
                        }}
                        disabled={deletingBatchId !== null || isCreatingBatch}
                        aria-label={`Hapus Batch ${batch.batch_number}`}
                        title={`Hapus Batch ${batch.batch_number}`}
                        className="rounded-lg p-2 text-rose-600 transition hover:bg-rose-50 disabled:cursor-wait disabled:opacity-50"
                      >
                        {deletingBatchId === batch.id ? (
                          <RefreshCw size={15} className="animate-spin" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => void createBatch()}
            disabled={isCreatingBatch || deletingBatchId !== null}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-sky-700 px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-800 disabled:cursor-wait disabled:opacity-60"
          >
            {isCreatingBatch ? (
              <RefreshCw size={15} className="animate-spin" />
            ) : (
              <Plus size={16} />
            )}
            {isCreatingBatch ? "Menambahkan..." : "Tambah Batch"}
          </button>
        </div>
      </header>

      {batchError && (
        <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {batchError}
        </p>
      )}

      <section className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">Quick Shortcuts</h2>
          <p className="text-sm text-slate-500">
            Select a module to inspect records in table view
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((shortcut) => {
            const Icon = shortcut.icon;
            const activeRecipientCount = scholarshipRecipients.filter(
              (recipient) =>
                (activeBatch === "All Batches" || recipient.batch === activeBatch) &&
                (activeProgram === "All Programs" || recipient.program === activeProgram),
            ).length;
            const shortcutDetail = shortcut.opensRecipients
              ? `${activeRecipientCount} active students`
              : shortcut.title === "Interview"
                ? `${interviewQueue.length} sessions queued`
                : "showsGoogleFormResponses" in shortcut
                  ? googleFormResponses.isPending
                    ? "Loading responses..."
                    : googleFormResponses.error
                      ? "Responses unavailable"
                      : `${googleFormResponses.data?.totalResponses ?? 0} responses received`
                : shortcut.detail;
            const cardContent = (
              <>
                <div>
                  <p className="text-xs text-slate-500">{shortcut.eyebrow}</p>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">
                    {shortcut.title}
                  </h3>
                  <p className={`mt-1.5 text-xs ${shortcut.detailClass}`}>
                    {shortcutDetail}
                  </p>
                </div>
                <span className={`rounded-lg p-3 ${shortcut.iconClass}`}>
                  <Icon size={20} />
                </span>
              </>
            );
            const cardClassName =
              "flex min-h-[104px] min-w-0 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-sky-200 hover:shadow-md sm:px-5";

            if (shortcut.opensRecipients) {
              return (
                <button
                  key={shortcut.title}
                  type="button"
                  onClick={() => {
                    setRecipientsSearch("");
                    setIsRecipientsOpen(true);
                    if (!areProgramPeriodsLoaded && !isLoadingProgramPeriods) {
                      void loadProgramPeriodOptions();
                    }
                  }}
                  className={cardClassName}
                >
                  {cardContent}
                </button>
              );
            }

            return (
              <Link
                key={shortcut.title}
                href={shortcut.href}
                className={cardClassName}
              >
                {cardContent}
              </Link>
            );
          })}
        </div>
      </section>

      <div className="mt-5 grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
        <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Applicant Pipeline</h2>
              <p className="text-sm text-slate-500">
                Filter by program track or advance candidates to the next stage
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void fetchApplicants()}
                disabled={isApplicantsLoading}
                aria-label="Refresh applicants"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw size={15} className={isApplicantsLoading ? "animate-spin" : ""} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  setAllApplicantsSearch("");
                  setAllApplicantsProgram("All Programs");
                  setIsAllApplicantsOpen(true);
                }}
                className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm font-medium text-sky-800 transition hover:bg-sky-100"
              >
                See all applicants ({activeApplicantsCount})
              </button>
            </div>
          </div>

          {applicantsError && (
            <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {applicantsError}
            </p>
          )}
          {statusError && (
            <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {statusError}
            </p>
          )}
          {statusNotice && (
            <p
              role="status"
              className={`mt-3 rounded-lg px-3 py-2 text-sm ${
                isStatusNoticeWarning
                  ? "bg-amber-50 text-amber-800"
                  : "bg-emerald-50 text-emerald-800"
              }`}
            >
              {statusNotice}
            </p>
          )}
          {canResendEmail && emailFailuresError && (
            <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {emailFailuresError}
            </p>
          )}
          {canResendEmail && failedApplicantEmails.length > 0 && (
            <section aria-label="Email Foundation yang gagal" className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <h3 className="font-semibold text-amber-950">Email Foundation gagal terkirim</h3>
              <ul className="mt-2 space-y-2">
                {failedApplicantEmails.map((emailLog) => (
                  <li key={emailLog.log_id} className="flex flex-col gap-2 rounded-md border border-amber-100 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-medium text-slate-900">
                        {emailLog.applicant_name} · {emailLog.event_type.replace(/_/g, " ")}
                      </p>
                      <p className="break-all text-xs text-slate-600">
                        {emailLog.recipient_email || "Email penerima tidak tersedia"}
                        {emailLog.error_message ? ` · ${emailLog.error_message}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void resendApplicantEmail(emailLog)}
                      disabled={resendingEmailLogId !== null}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-wait disabled:opacity-60"
                    >
                      <Send size={14} />
                      {resendingEmailLogId === emailLog.log_id ? "Mengirim..." : "Kirim Ulang"}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <label className="mt-4 flex h-10 w-full max-w-[300px] items-center gap-2.5 rounded-lg border border-slate-200 px-3 text-slate-400 focus-within:border-sky-400">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name or WhatsApp..."
              className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              aria-label="Search applicants by name or WhatsApp"
            />
          </label>

          <div className="mt-4 flex flex-wrap gap-1.5 border-b border-slate-100 pb-3">
            {programFilters.map((program) => (
              <button
                key={program}
                type="button"
                onClick={() => setActiveProgram(program)}
                className={`shrink-0 rounded-md px-3 py-2 text-xs transition ${
                  activeProgram === program
                    ? "bg-sky-100 font-medium text-sky-800"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {program}
              </button>
            ))}
          </div>

          <div className="mt-3 space-y-3 2xl:hidden">
            {isApplicantsLoading && filteredApplicants.length === 0 ? (
              <p className="rounded-lg border border-slate-100 px-3 py-6 text-center text-sm text-slate-500">
                Loading applicants...
              </p>
            ) : filteredApplicants.length === 0 ? (
              <p className="rounded-lg border border-slate-100 px-3 py-6 text-center text-sm text-slate-500">
                {applicantsError
                  ? "Applicant data unavailable."
                  : "No applicants match your search."}
              </p>
            ) : (
              filteredApplicants.slice(0, 5).map((applicant) => (
                <article
                  key={applicant.id}
                  className="rounded-lg border border-slate-200 bg-white p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-medium text-slate-600">
                        {applicant.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="break-words text-sm font-medium text-slate-900">
                          {applicant.name}
                        </p>
                        <p className="break-all text-xs text-slate-500">
                          WhatsApp: {applicant.contact}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] ${stageStyle(applicant.stage)}`}
                    >
                      {applicant.stage}
                    </span>
                  </div>
                  <p className="mt-3 break-words text-xs text-slate-600">
                    Program: {applicant.program}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {renderActionControl(applicant)}
                    <button
                      type="button"
                      onClick={() => setSelectedApplicant(applicant)}
                      className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-800 transition hover:bg-sky-100"
                    >
                      Lihat Data Diri
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>

          <div className="mt-3 hidden overflow-hidden 2xl:block">
            <table className="w-full table-fixed border-collapse text-left text-sm">
              <colgroup>
                <col className="w-[30%]" />
                <col className="w-[20%]" />
                <col className="w-[16%]" />
                <col className="w-[34%]" />
              </colgroup>
              <thead>
                <tr className="bg-slate-50 text-slate-600">
                  {["Applicant", "Program", "Stage", "Action"].map((label) => (
                    <th key={label} className="px-3 py-3 font-medium">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredApplicants.slice(0, 5).map((applicant) => (
                  <tr key={applicant.id} className="border-b border-slate-100 last:border-0">
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-medium text-slate-600">
                          {applicant.initials}
                        </span>
                        <span className="min-w-0">
                          <span className="block max-w-full truncate whitespace-nowrap text-sm font-medium text-slate-900">
                            {applicant.name}
                          </span>
                          <span className="block max-w-[190px] truncate text-xs text-slate-500">
                            WhatsApp: {applicant.contact}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="break-words px-3 py-3.5 text-xs text-slate-600">
                      {applicant.program}
                    </td>
                    <td className="px-3 py-3.5">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] ${stageStyle(applicant.stage)}`}>
                        {applicant.stage}
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        {renderActionControl(applicant)}
                        <button
                          type="button"
                          onClick={() => setSelectedApplicant(applicant)}
                          className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-medium text-sky-800 transition hover:bg-sky-100"
                        >
                          Lihat Data Diri
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {isApplicantsLoading && filteredApplicants.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-2 py-8 text-center text-slate-500">
                      Loading applicants...
                    </td>
                  </tr>
                )}
                {!isApplicantsLoading && filteredApplicants.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-2 py-8 text-center text-slate-500">
                      {applicantsError ? "Applicant data unavailable." : "No applicants match your search."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="flex flex-col gap-3 xl:col-span-4">
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Selection Funnel</h2>
              <button
                type="button"
                onClick={() => setActiveProgram("All Programs")}
                className="text-xs font-medium text-sky-700 hover:underline"
              >
                Reset
              </button>
            </div>
            <div className="space-y-1.5">
              {funnelSteps.map((step) => (
                <div key={step.label} className="rounded-lg border border-slate-200 bg-slate-50/80 px-3 py-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{step.label}</span>
                    <span className="text-sm font-semibold text-slate-900">{step.count}</span>
                  </div>
                  <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${step.color}`}
                      style={{ width: `${(step.count / maxFunnelCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Interview Queue</h2>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-medium text-amber-800">
                {interviewQueue.length} queued
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {interviewQueue.slice(0, 3).map((candidate) => (
                <div
                  key={candidate.id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {candidate.name}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {candidate.program} · {candidate.time}
                    </p>
                  </div>
                  <Link
                    href="/training-course/interview"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-sky-100 px-2.5 py-1.5 text-[11px] font-medium text-sky-800 transition hover:bg-sky-200"
                  >
                    {candidate.stage === "Invited" ? <Send size={13} /> : <CalendarDays size={13} />}
                    {candidate.action}
                  </Link>
                </div>
              ))}
              {interviewQueue.length === 0 && (
                <p className="py-4 text-sm text-slate-500">Belum ada kandidat di antrean interview untuk batch ini.</p>
              )}
            </div>
          </section>

        </aside>
      </div>

      {isAllApplicantsOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-2 backdrop-blur-[2px] sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsAllApplicantsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="all-applicants-title"
            className="flex h-[94dvh] max-h-[900px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:h-[90vh]"
          >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:gap-4 sm:px-7 sm:py-4">
              <div>
                <h2 id="all-applicants-title" className="text-xl font-semibold text-slate-950 sm:text-2xl">
                  All Applicants
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {allApplicantsFiltered.length} of {activeApplicantsCount} applicants
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAllApplicantsOpen(false)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close applicants list"
              >
                <X size={22} />
              </button>
            </header>

            <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:flex-row sm:items-center sm:px-7 sm:py-4">
              <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 text-slate-400 focus-within:border-sky-400 sm:max-w-md">
                <Search size={17} />
                <input
                  value={allApplicantsSearch}
                  onChange={(event) => setAllApplicantsSearch(event.target.value)}
                  placeholder="Search name or WhatsApp..."
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                  aria-label="Search all applicants by name or WhatsApp"
                />
              </label>
              <select
                value={allApplicantsProgram}
                onChange={(event) => setAllApplicantsProgram(event.target.value)}
                className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-sky-400 sm:w-auto"
                aria-label="Filter applicants by program"
              >
                {programFilters.map((program) => (
                  <option key={program} value={program}>
                    {program}
                  </option>
                ))}
              </select>
            </div>

            {statusError && (
              <p role="alert" className="mx-5 mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:mx-7">
                {statusError}
              </p>
            )}
            {statusNotice && (
              <p
                role="status"
                className={`mx-5 mt-3 rounded-lg px-3 py-2 text-sm sm:mx-7 ${
                  isStatusNoticeWarning
                    ? "bg-amber-50 text-amber-800"
                    : "bg-emerald-50 text-emerald-800"
                }`}
              >
                {statusNotice}
              </p>
            )}

            <div className="min-h-0 flex-1 overflow-auto p-2 sm:p-6">
              <div role="table" aria-label="All applicants" className="min-w-[1040px] text-sm">
                <div role="rowgroup">
                  <div
                    role="row"
                    className="sticky top-0 z-10 grid grid-cols-[minmax(240px,2fr)_minmax(150px,1.2fr)_minmax(130px,1fr)_minmax(390px,2.4fr)] border-b border-slate-200 bg-slate-50 text-slate-600 shadow-[0_1px_0_0_#e2e8f0]"
                  >
                    {["Applicant", "Program", "Stage", "Action"].map((label) => (
                      <div key={label} role="columnheader" className="px-4 py-3.5 font-medium">
                        {label}
                      </div>
                    ))}
                  </div>
                </div>
                <div role="rowgroup">
                  {allApplicantsFiltered.map((applicant) => (
                    <div
                      key={applicant.id}
                      role="row"
                      className="grid min-h-[76px] grid-cols-[minmax(240px,2fr)_minmax(150px,1.2fr)_minmax(130px,1fr)_minmax(390px,2.4fr)] items-center border-b border-slate-100 last:border-0 hover:bg-slate-50/70"
                    >
                      <div role="cell" className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
                            {applicant.initials}
                          </span>
                          <span className="min-w-0">
                            <span className="block whitespace-nowrap font-medium text-slate-900">
                              {applicant.name}
                            </span>
                            <span className="block max-w-[240px] truncate text-xs text-slate-500">
                              WhatsApp: {applicant.contact}
                            </span>
                          </span>
                        </div>
                      </div>
                      <div role="cell" className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {applicant.program}
                      </div>
                      <div role="cell" className="px-4 py-3">
                        <span className={`rounded-full px-3 py-1.5 text-xs ${stageStyle(applicant.stage)}`}>
                          {applicant.stage}
                        </span>
                      </div>
                      <div role="cell" className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-3">
                          {renderActionControl(applicant)}
                          <button
                            type="button"
                            onClick={() => setSelectedApplicant(applicant)}
                            className="whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 transition hover:bg-sky-100"
                          >
                            Lihat Data Diri
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setApplicantDeleteError("");
                              setApplicantToDelete(applicant);
                            }}
                            disabled={deletingApplicantId !== null}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:cursor-wait disabled:opacity-50"
                          >
                            <Trash2 size={13} />
                            Hapus
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {isApplicantsLoading && allApplicantsFiltered.length === 0 && (
                    <div role="row">
                      <div role="cell" className="px-4 py-16 text-center text-slate-500">
                        Loading applicants...
                      </div>
                    </div>
                  )}
                  {!isApplicantsLoading && allApplicantsFiltered.length === 0 && (
                    <div role="row">
                      <div role="cell" className="px-4 py-16 text-center text-slate-500">
                        {applicantsError ? "Applicant data unavailable." : "No applicants match your search."}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 sm:px-7">
              <span>Showing {allApplicantsFiltered.length} applicants</span>
              <button
                type="button"
                onClick={() => setIsAllApplicantsOpen(false)}
                className="rounded-lg bg-slate-100 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-200"
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}

      {isRecipientsOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-2 backdrop-blur-[2px] sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsRecipientsOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="scholarship-recipients-title"
            className="flex h-[94dvh] max-h-[900px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:h-[90vh]"
          >
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:gap-4 sm:px-7 sm:py-4">
              <div>
                <h2
                  id="scholarship-recipients-title"
                  className="text-xl font-semibold text-slate-950 sm:text-2xl"
                >
                  Scholarship Recipients
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {filteredRecipients.length} dari {scholarshipRecipients.length} mahasiswa penerima beasiswa
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRecipientsOpen(false)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Close scholarship recipients"
              >
                <X size={22} />
              </button>
            </header>

            <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-7 sm:py-4">
              <label className="flex h-11 min-w-0 items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 text-slate-400 focus-within:border-sky-400 sm:max-w-md">
                <Search size={17} />
                <input
                  value={recipientsSearch}
                  onChange={(event) => setRecipientsSearch(event.target.value)}
                  placeholder="Cari nama, kampus, program..."
                  className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
                  aria-label="Cari mahasiswa penerima beasiswa"
                />
              </label>
              {recipientEditNotice && (
                <p
                  role="status"
                  className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
                >
                  {recipientEditNotice}
                </p>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-3 sm:p-4 lg:p-6">
              <div className="space-y-3 lg:hidden">
                {filteredRecipients.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
                    Tidak ada mahasiswa yang cocok dengan pencarian.
                  </p>
                ) : (
                  filteredRecipients.map((recipient) => (
                    <article
                      key={recipient.id}
                      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="break-words font-semibold text-slate-900">
                            {recipient.name}
                          </h3>
                          <p className="mt-1 break-words text-xs text-slate-500">
                            {recipient.institution} — {recipient.major}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">
                          Aktif
                        </span>
                      </div>
                      <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3 text-xs">
                        <div className="min-w-0">
                          <dt className="text-slate-500">Program</dt>
                          <dd className="mt-0.5 break-words font-medium text-slate-800">
                            {recipient.program}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-slate-500">Periode Program</dt>
                          <dd className="mt-0.5 break-words font-medium text-slate-800">
                            {getRecipientPeriodLabel(
                              recipient.scholarship,
                              recipient.batch,
                            )}
                          </dd>
                        </div>
                        <div className="min-w-0">
                          <dt className="text-slate-500">Beasiswa</dt>
                          <dd className="mt-0.5 break-words font-medium text-slate-800">
                            {recipient.scholarship}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-slate-500">Batch</dt>
                          <dd className="mt-0.5 font-medium text-slate-800">
                            Batch {recipient.batch}
                          </dd>
                        </div>
                      </dl>
                      <div className="mt-4">{renderRecipientActions(recipient)}</div>
                    </article>
                  ))
                )}
              </div>

              <div className="hidden lg:block">
              <table className="w-full table-fixed border-collapse text-left text-xs xl:text-sm">
                <colgroup>
                  <col style={{ width: "16%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "16%" }} />
                  <col style={{ width: "17%" }} />
                  <col style={{ width: "8%" }} />
                  <col style={{ width: "8%" }} />
                  <col style={{ width: "21%" }} />
                </colgroup>
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {[
                      "Mahasiswa",
                      "Program",
                      "Periode Program",
                      "Beasiswa",
                      "Batch",
                      "Status",
                      "Aksi",
                    ].map((label) => (
                      <th key={label} className="px-4 py-3.5 font-medium">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredRecipients.map((recipient) => (
                      <tr
                        key={recipient.id}
                        className="border-b border-slate-100 last:border-0 transition hover:bg-slate-50/70"
                      >
                        <td className="break-words px-3 py-3">
                          <p className="font-medium text-slate-900">{recipient.name}</p>
                          <p className="mt-0.5 break-words text-[11px] text-slate-500">
                            {recipient.institution} — {recipient.major}
                          </p>
                        </td>
                        <td className="break-words px-3 py-3 text-slate-600">
                          {recipient.program}
                        </td>
                        <td className="break-words px-3 py-3 text-slate-600">
                          {getRecipientPeriodLabel(
                            recipient.scholarship,
                            recipient.batch,
                          )}
                        </td>
                        <td className="break-words px-3 py-3 text-slate-600">
                          {recipient.scholarship}
                        </td>
                        <td className="break-words px-3 py-3 text-slate-600">
                          Batch {recipient.batch}
                        </td>
                        <td className="px-3 py-3">
                          <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                            Aktif
                          </span>
                        </td>
                        <td className="px-2 py-3">{renderRecipientActions(recipient)}</td>
                      </tr>
                    ))}
                  {filteredRecipients.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-4 py-16 text-center text-slate-500">
                        Tidak ada mahasiswa yang cocok dengan pencarian.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-3 text-xs text-slate-500 sm:px-7">
              <span>Menampilkan {filteredRecipients.length} mahasiswa</span>
              <button
                type="button"
                onClick={() => setIsRecipientsOpen(false)}
                className="rounded-lg bg-slate-100 px-4 py-2 font-medium text-slate-700 transition hover:bg-slate-200"
              >
                Tutup
              </button>
            </footer>
          </section>
        </div>
      )}

      {applicantToEdit && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-[2px] sm:p-5"
          onClick={(event) => {
            if (
              event.target === event.currentTarget &&
              savingEditedApplicantId === null
            ) {
              setApplicantToEdit(null);
              setRecipientEditError("");
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-recipient-title"
            className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
              <div>
                <p className="text-xs font-medium text-sky-700">
                  Edit Penerima Beasiswa · ID {applicantToEdit.id}
                </p>
                <h2
                  id="edit-recipient-title"
                  className="mt-1 text-xl font-semibold text-slate-950"
                >
                  Ubah Data Pendaftar
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setApplicantToEdit(null);
                  setRecipientEditError("");
                }}
                disabled={savingEditedApplicantId !== null}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                aria-label="Tutup form edit"
              >
                <X size={20} />
              </button>
            </header>

            <form onSubmit={saveRecipientEdit} className="flex min-h-0 flex-col">
              <div className="grid gap-4 overflow-y-auto px-5 py-5 sm:grid-cols-2 sm:px-6">
                <label className="text-sm font-medium text-slate-700">
                  Nama lengkap
                  <input
                    required
                    maxLength={200}
                    value={recipientEditForm.nama_lengkap}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        nama_lengkap: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Batch
                  <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    value={recipientEditForm.batch_number}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        batch_number: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Program / beasiswa
                  <input
                    required
                    value={recipientEditForm.pendaftaran}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        pendaftaran: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                  <span
                    aria-live="polite"
                    className="mt-1.5 block text-xs font-normal text-slate-500"
                  >
                    Periode program:{" "}
                    {isLoadingProgramPeriods
                      ? "Memuat..."
                      : programPeriodError
                        ? programPeriodError
                        : selectedProgramPeriod
                          ? formatDateRange(
                              selectedProgramPeriod.startDate,
                              selectedProgramPeriod.endDate,
                            )
                          : "Belum tersedia untuk program ini"}
                  </span>
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Email Address
                  <input
                    type="email"
                    maxLength={255}
                    value={recipientEditForm.email_aktif}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        email_aktif: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Nomor WhatsApp
                  <input
                    required
                    type="tel"
                    maxLength={30}
                    value={recipientEditForm.nomor_whatsapp}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        nomor_whatsapp: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Tempat lahir
                  <input
                    required
                    value={recipientEditForm.tempat_lahir}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        tempat_lahir: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Tanggal lahir
                  <input
                    required
                    type="date"
                    value={recipientEditForm.tanggal_lahir}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        tanggal_lahir: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Jenis kelamin
                  <select
                    required
                    value={recipientEditForm.jenis_kelamin}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        jenis_kelamin: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  >
                    <option value="" disabled>
                      Pilih jenis kelamin
                    </option>
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                  Alamat sesuai KTP
                  <input
                    required
                    value={recipientEditForm.alamat_ktp}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        alamat_ktp: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                  Alamat domisili
                  <input
                    required
                    value={recipientEditForm.domisili}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        domisili: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Pendidikan terakhir
                  <input
                    required
                    value={recipientEditForm.jenjang_pendidikan}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        jenjang_pendidikan: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Institusi pendidikan
                  <input
                    required
                    maxLength={200}
                    value={recipientEditForm.instansi_pendidikan_akhir}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        instansi_pendidikan_akhir: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Jurusan / program studi
                  <input
                    required
                    maxLength={200}
                    value={recipientEditForm.prodi}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        prodi: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                  Status pendidikan
                  <input
                    required
                    maxLength={100}
                    value={recipientEditForm.status_pendidikan}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        status_pendidikan: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                  Asal instansi
                  <input
                    required
                    value={recipientEditForm.asal_instansi}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        asal_instansi: event.target.value,
                      }))
                    }
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                  Esai motivasi
                  <textarea
                    required
                    rows={6}
                    value={recipientEditForm.esai_motivasi}
                    onChange={(event) =>
                      setRecipientEditForm((current) => ({
                        ...current,
                        esai_motivasi: event.target.value,
                      }))
                    }
                    className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2 font-normal outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
                {recipientEditError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 sm:col-span-2"
                  >
                    {recipientEditError}
                  </p>
                )}
              </div>
              <footer className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3 sm:px-6">
                <button
                  type="button"
                  onClick={() => {
                    setApplicantToEdit(null);
                    setRecipientEditError("");
                  }}
                  disabled={savingEditedApplicantId !== null}
                  className="rounded-lg bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEditedApplicantId !== null}
                  className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-wait disabled:opacity-60"
                >
                  {savingEditedApplicantId !== null
                    ? "Menyimpan..."
                    : "Simpan Perubahan"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {selectedApplicant && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-2 backdrop-blur-[2px] sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedApplicant(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashboard-applicant-profile-title"
            className="flex max-h-[96dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:max-h-[88vh]"
          >
            <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
              <div>
                <p className="text-xs font-medium text-sky-700">
                  Applicant Profile · Batch {selectedApplicant.batch}
                </p>
                <h2
                  id="dashboard-applicant-profile-title"
                  className="mt-1 text-xl font-semibold text-slate-950"
                >
                  {selectedApplicant.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Tutup data diri"
              >
                <X size={20} />
              </button>
            </header>
            <dl className="grid grid-cols-1 gap-4 overflow-y-auto px-4 py-4 text-sm sm:grid-cols-2 sm:px-6 sm:py-5">
              {[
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
                ["Status Screening", selectedApplicant.stage],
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

      {batchToDelete && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[2px] sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget && deletingBatchId === null) {
              setBatchToDelete(null);
              setBatchDeleteError("");
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-batch-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <Trash2 size={22} />
            </div>
            <h2 id="delete-batch-title" className="text-lg font-semibold text-slate-950">
              Apakah anda yakin ingin menghapus batch?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Batch {batchToDelete.batch_number} beserta semua data pendaftarnya akan dihapus.
              Batch yang memiliki Registration terkait tidak dapat dihapus.
            </p>
            {batchDeleteError && (
              <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {batchDeleteError}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setBatchToDelete(null);
                  setBatchDeleteError("");
                }}
                disabled={deletingBatchId !== null}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Batalkan
              </button>
              <button
                type="button"
                onClick={() => void removeBatch()}
                disabled={deletingBatchId !== null}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60"
              >
                {deletingBatchId !== null && <RefreshCw size={15} className="animate-spin" />}
                {deletingBatchId !== null ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </section>
        </div>
      )}

      {applicantToDelete && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 p-3 backdrop-blur-[2px] sm:p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget && deletingApplicantId === null) {
              setApplicantToDelete(null);
              setApplicantDeleteError("");
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-applicant-title"
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <Trash2 size={22} />
            </div>
            <h2 id="delete-applicant-title" className="text-lg font-semibold text-slate-950">
              Hapus applicant?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Data pendaftaran <span className="font-semibold">{applicantToDelete.name}</span> akan
              dihapus permanen. Applicant dengan Registration terkait tidak dapat dihapus.
            </p>
            {applicantDeleteError && (
              <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                {applicantDeleteError}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setApplicantToDelete(null);
                  setApplicantDeleteError("");
                }}
                disabled={deletingApplicantId !== null}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                Batalkan
              </button>
              <button
                type="button"
                onClick={() => void removeApplicant()}
                disabled={deletingApplicantId !== null}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60"
              >
                {deletingApplicantId !== null && <RefreshCw size={15} className="animate-spin" />}
                {deletingApplicantId !== null ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
