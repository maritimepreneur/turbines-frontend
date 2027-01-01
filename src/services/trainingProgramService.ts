import axios from "axios";
import axiosInstance from "@/lib/axios";

export type TimelineItem = {
  label: string;
  date: string;
};

export type ProgramIconKey = "graduation" | "wrench" | "award" | "sparkles";
export type ProgramBadgeColor = "emerald" | "sky" | "slate" | "indigo";

export type TrainingProgram = {
  id: number;
  name: string;
  level: string | null;
  duration: string | null;
  seats: number;
  icon_key: ProgramIconKey;
  badge_color: ProgramBadgeColor;
  description: string | null;
  highlights: string[];
  summary: string | null;
  batch_label: string | null;
  start_date: string | null;
  end_date: string | null;
  reference_url: string | null;
  benefits: string[];
  eligibility: string[];
  modules: string[];
  selection_timeline: TimelineItem[];
  training_timeline: TimelineItem[];
  is_active: boolean;
  program_category: "FOUNDATION" | "SPECIALIZATION" | null;
  is_scholarship: boolean;
  acronym_title: string | null;
  slug: string | null;
  price: number;
};

export type TrainingProgramPayload = Omit<TrainingProgram, "id">;

export const PROGRAM_ICON_OPTIONS: Array<{ value: ProgramIconKey; label: string }> = [
  { value: "graduation", label: "Topi Wisuda" },
  { value: "wrench", label: "Kunci Teknis" },
  { value: "award", label: "Medali / Award" },
  { value: "sparkles", label: "Bintang / Baru" },
];

export const PROGRAM_BADGE_OPTIONS: Array<{ value: ProgramBadgeColor; label: string; className: string }> = [
  { value: "emerald", label: "Hijau", className: "bg-emerald-100 text-emerald-800" },
  { value: "sky", label: "Biru", className: "bg-sky-100 text-sky-800" },
  { value: "slate", label: "Abu", className: "bg-slate-100 text-slate-700" },
  { value: "indigo", label: "Indigo", className: "bg-indigo-100 text-indigo-800" },
];

export function getProgramBadgeClass(color: string | null | undefined): string {
  const match = PROGRAM_BADGE_OPTIONS.find((opt) => opt.value === color);
  return match?.className ?? "bg-emerald-100 text-emerald-800";
}

export async function getTrainingPrograms(): Promise<TrainingProgram[]> {
  try {
    const response = await axiosInstance.get<{ data: TrainingProgram[] }>("/api/training-programs/");
    return Array.isArray(response.data?.data) ? response.data.data : [];
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      (error.response?.status === 404 || error.message === "Network Error")
    ) {
      return [];
    }
    throw error;
  }
}

export async function createTrainingProgram(
  payload: Partial<TrainingProgramPayload> & { name: string },
): Promise<TrainingProgram> {
  const response = await axiosInstance.post<{ data: TrainingProgram }>(
    "/api/training-programs/create",
    payload,
  );
  if (!response.data?.data) {
    throw new Error("Respons pembuatan jalur program tidak sesuai format.");
  }
  return response.data.data;
}

export async function updateTrainingProgram(
  id: number,
  payload: Partial<TrainingProgramPayload>,
): Promise<TrainingProgram> {
  const response = await axiosInstance.put<{ data: TrainingProgram }>(
    `/api/training-programs/update/${id}`,
    payload,
  );
  if (!response.data?.data) {
    throw new Error("Respons pembaruan jalur program tidak sesuai format.");
  }
  return response.data.data;
}

export async function deleteTrainingProgram(id: number): Promise<void> {
  await axiosInstance.delete(`/api/training-programs/${id}`);
}
