import axiosInstance from "@/lib/axios";

export type FormDataApplicant = {
  id: number;
  batch_number: number;
  timestamp: string;
  nama_lengkap: string;
  nomor_whatsapp: string;
  tempat_lahir: string;
  jenis_kelamin: string;
  alamat_ktp: string;
  domisili: string;
  pendaftaran: string;
  status: string;
  instansi_pendidikan_akhir: string;
  prodi: string;
  status_pendidikan: string;
  nik?: string | null;
  nim?: string | null;
  tanggal_lahir?: string | null;
  agama?: string | null;
  kewarganegaraan?: string | null;
  status_pernikahan?: string | null;
  email_aktif?: string | null;
  nomor_telepon?: string | null;
  alamat_lengkap?: string | null;
  provinsi?: string | null;
  kota_kabupaten?: string | null;
  kecamatan?: string | null;
  kelurahan_desa?: string | null;
  kode_pos?: string | null;
  jenjang_pendidikan?: string | null;
  fakultas?: string | null;
  kelas_semester?: string | null;
  tahun_masuk?: string | null;
  tahun_ajaran?: string | null;
  asal_instansi?: string | null;
  link_cv?: string | null;
  cv_filename?: string | null;
  esai_motivasi?: string | null;
  interview_datetime?: string | null;
  interviewer_name?: string | null;
  selection_status?: string | null;
  whatsapp_notifications_opt_in?: boolean;
};

export type ApplicantPipelineStatus =
  | "Registered"
  | "Eligible"
  | "Invited"
  | "Scheduled"
  | "Needs Review"
  | "Done";

export type TrainingCourseApplicantEditPayload = Partial<
  Pick<
    FormDataApplicant,
    | "batch_number"
    | "tempat_lahir"
    | "tanggal_lahir"
    | "jenis_kelamin"
    | "nama_lengkap"
    | "email_aktif"
    | "nomor_whatsapp"
    | "alamat_ktp"
    | "alamat_lengkap"
    | "domisili"
    | "jenjang_pendidikan"
    | "pendaftaran"
    | "instansi_pendidikan_akhir"
    | "prodi"
    | "status_pendidikan"
    | "asal_instansi"
    | "esai_motivasi"
  >
>;

export type NotificationChannelStatus =
  | "sent"
  | "not_configured"
  | "not_opted_in"
  | "no_recipient"
  | "invalid_recipient"
  | "failed"
  | "not_required";

export type ApplicantNotificationReport = {
  email: { status: NotificationChannelStatus };
  whatsapp: { status: NotificationChannelStatus };
};

export type FailedApplicantEmail = {
  log_id: number;
  formdata_id: number;
  event_type: string;
  recipient_email: string | null;
  subject: string;
  error_message: string | null;
  created_at: string | null;
  applicant_name: string;
};

function isFailedApplicantEmail(value: unknown): value is FailedApplicantEmail {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.log_id === "number" &&
    typeof record.formdata_id === "number" &&
    typeof record.event_type === "string" &&
    (record.recipient_email === null || typeof record.recipient_email === "string") &&
    typeof record.subject === "string" &&
    (record.error_message === null || typeof record.error_message === "string") &&
    (record.created_at === null || typeof record.created_at === "string") &&
    typeof record.applicant_name === "string"
  );
}

function isNotificationChannelStatus(value: unknown): value is NotificationChannelStatus {
  return (
    value === "sent" ||
    value === "not_configured" ||
    value === "not_opted_in" ||
    value === "no_recipient" ||
    value === "invalid_recipient" ||
    value === "failed" ||
    value === "not_required"
  );
}

function getNotificationReport(value: unknown): ApplicantNotificationReport | undefined {
  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  const email = record.email;
  const whatsapp = record.whatsapp;
  if (!email || typeof email !== "object" || !whatsapp || typeof whatsapp !== "object") {
    return undefined;
  }
  const emailStatus = (email as Record<string, unknown>).status;
  const whatsappStatus = (whatsapp as Record<string, unknown>).status;
  if (
    !isNotificationChannelStatus(emailStatus) ||
    !isNotificationChannelStatus(whatsappStatus)
  ) {
    return undefined;
  }
  return {
    email: { status: emailStatus },
    whatsapp: { status: whatsappStatus },
  };
}

export function formatApplicantNotificationReport(
  report: ApplicantNotificationReport | undefined,
): string {
  if (!report) return "";
  const label = (
    status: NotificationChannelStatus,
    channel: "email" | "whatsapp",
  ) => {
    switch (status) {
      case "sent":
        return "terkirim";
      case "not_configured":
        return "belum dikonfigurasi";
      case "not_opted_in":
        return "belum disetujui pendaftar";
      case "no_recipient":
        return channel === "email" ? "alamat tidak tersedia" : "nomor tidak tersedia";
      case "invalid_recipient":
        return channel === "email"
          ? "alamat tidak valid"
          : "nomor WhatsApp tidak valid";
      case "failed":
        return "gagal dikirim";
      case "not_required":
        return "tidak diperlukan untuk perubahan ini";
    }
  };
  return `Notifikasi — Email: ${label(report.email.status, "email")}; WhatsApp: ${label(report.whatsapp.status, "whatsapp")}.`;
}

function isFormDataApplicant(value: unknown): value is FormDataApplicant {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "number" &&
    typeof record.batch_number === "number" &&
    typeof record.timestamp === "string" &&
    typeof record.nama_lengkap === "string" &&
    typeof record.nomor_whatsapp === "string" &&
    typeof record.tempat_lahir === "string" &&
    typeof record.jenis_kelamin === "string" &&
    typeof record.alamat_ktp === "string" &&
    typeof record.domisili === "string" &&
    typeof record.pendaftaran === "string" &&
    typeof record.status === "string" &&
    typeof record.instansi_pendidikan_akhir === "string" &&
    typeof record.prodi === "string" &&
    typeof record.status_pendidikan === "string" &&
    [
      "nik",
      "nim",
      "tanggal_lahir",
      "agama",
      "kewarganegaraan",
      "status_pernikahan",
      "email_aktif",
      "nomor_telepon",
      "alamat_lengkap",
      "provinsi",
      "kota_kabupaten",
      "kecamatan",
      "kelurahan_desa",
      "kode_pos",
      "jenjang_pendidikan",
      "fakultas",
      "kelas_semester",
      "tahun_masuk",
      "tahun_ajaran",
      "asal_instansi",
      "link_cv",
      "cv_filename",
      "esai_motivasi",
    ].every(
      (key) =>
        record[key] === undefined ||
        record[key] === null ||
        typeof record[key] === "string",
    ) &&
    (record.interview_datetime === undefined ||
      record.interview_datetime === null ||
      typeof record.interview_datetime === "string") &&
    (record.interviewer_name === undefined ||
      record.interviewer_name === null ||
      typeof record.interviewer_name === "string") &&
    (record.selection_status === undefined ||
      record.selection_status === null ||
      typeof record.selection_status === "string") &&
    (record.whatsapp_notifications_opt_in === undefined ||
      typeof record.whatsapp_notifications_opt_in === "boolean")
  );
}

export async function getTrainingCourseApplicants(): Promise<FormDataApplicant[]> {
  const response = await axiosInstance.get<unknown>("/api/formdata/");
  const payload = response.data as { data?: unknown } | null;
  if (!payload || !Array.isArray(payload.data)) {
    throw new Error("Respons data Form Data tidak sesuai format.");
  }
  const applicants = payload.data.filter(isFormDataApplicant);
  if (applicants.length !== payload.data.length) {
    throw new Error("Respons data Form Data tidak sesuai format.");
  }
  return applicants;
}

export async function getFailedApplicantEmails(): Promise<FailedApplicantEmail[]> {
  const response = await axiosInstance.get<unknown>("/api/formdata/email-failures");
  const payload = response.data as { data?: unknown } | null;
  if (!payload || !Array.isArray(payload.data)) {
    throw new Error("Respons daftar email gagal tidak sesuai format.");
  }
  const failures = payload.data.filter(isFailedApplicantEmail);
  if (failures.length !== payload.data.length) {
    throw new Error("Respons daftar email gagal tidak sesuai format.");
  }
  return failures;
}

export async function resendFailedApplicantEmail(
  applicantId: number,
  eventType: string,
): Promise<"sent" | "failed"> {
  const response = await axiosInstance.post<{
    data?: { status?: string };
  }>(`/api/formdata/${applicantId}/resend-email`, { event_type: eventType });
  if (response.data.data?.status !== "sent" && response.data.data?.status !== "failed") {
    throw new Error("Respons kirim ulang email tidak sesuai format.");
  }
  return response.data.data.status;
}

export async function getMyTrainingCourseApplications(): Promise<FormDataApplicant[]> {
  const response = await axiosInstance.get<unknown>("/api/formdata/my");
  const payload = response.data as { data?: unknown } | null;
  if (!payload || !Array.isArray(payload.data)) {
    throw new Error("Respons data pendaftaran saya tidak sesuai format.");
  }
  const applications = payload.data.filter(isFormDataApplicant);
  if (applications.length !== payload.data.length) {
    throw new Error("Respons data pendaftaran saya tidak sesuai format.");
  }
  return applications;
}

export async function updateTrainingCourseApplicantStatus(
  applicantId: number,
  status: ApplicantPipelineStatus,
): Promise<ApplicantNotificationReport | undefined> {
  const response = await axiosInstance.patch<unknown>(
    `/api/formdata/${applicantId}/pipeline-status`,
    { status },
  );
  const payload = response.data as { notifications?: unknown } | null;
  return getNotificationReport(payload?.notifications);
}

export async function updateTrainingCourseApplicant(
  applicantId: number,
  applicant: TrainingCourseApplicantEditPayload,
): Promise<FormDataApplicant> {
  const response = await axiosInstance.put<unknown>(
    `/api/formdata/${applicantId}`,
    applicant,
  );
  const payload = response.data as { data?: unknown } | null;
  if (!payload || !isFormDataApplicant(payload.data)) {
    throw new Error("Respons perubahan data applicant tidak sesuai format.");
  }
  return payload.data;
}

export async function scheduleTrainingCourseInterview(
  applicantId: number,
  schedule: { interview_datetime: string; interviewer_name: string },
): Promise<{
  applicant: FormDataApplicant;
  notifications?: ApplicantNotificationReport;
}> {
  const response = await axiosInstance.put<unknown>(
    `/api/formdata/${applicantId}/interview-schedule`,
    schedule,
  );
  const payload = response.data as
    | { data?: unknown; notifications?: unknown }
    | null;
  if (!payload || !isFormDataApplicant(payload.data)) {
    throw new Error("Respons jadwal interview tidak sesuai format.");
  }
  return {
    applicant: payload.data,
    notifications: getNotificationReport(payload.notifications),
  };
}

export async function updateMyWhatsAppNotificationPreference(
  optedIn: boolean,
): Promise<void> {
  await axiosInstance.patch("/api/formdata/my/notification-preferences", {
    whatsapp_notifications_opt_in: optedIn,
  });
}

export async function deleteTrainingCourseApplicant(applicantId: number): Promise<void> {
  await axiosInstance.delete(`/api/formdata/${applicantId}`);
}
