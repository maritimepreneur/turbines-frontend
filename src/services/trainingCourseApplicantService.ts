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
};

export type ApplicantPipelineStatus =
  | "Registered"
  | "Eligible"
  | "Invited"
  | "Scheduled"
  | "Needs Review"
  | "Done";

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
      typeof record.selection_status === "string")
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
) {
  await axiosInstance.patch(`/api/formdata/${applicantId}/pipeline-status`, { status });
}

export async function scheduleTrainingCourseInterview(
  applicantId: number,
  schedule: { interview_datetime: string; interviewer_name: string },
): Promise<FormDataApplicant> {
  const response = await axiosInstance.put<unknown>(
    `/api/formdata/${applicantId}/interview-schedule`,
    schedule,
  );
  const payload = response.data as { data?: unknown } | null;
  if (!payload || !isFormDataApplicant(payload.data)) {
    throw new Error("Respons jadwal interview tidak sesuai format.");
  }
  return payload.data;
}

export async function deleteTrainingCourseApplicant(applicantId: number): Promise<void> {
  await axiosInstance.delete(`/api/formdata/${applicantId}`);
}
