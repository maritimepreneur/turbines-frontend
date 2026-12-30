import axios from "axios";
import axiosInstance from "@/lib/axios";

export type TrainingBatch = {
  id: number;
  batch_number: number;
  is_active: boolean;
};

function isTrainingBatch(value: unknown): value is TrainingBatch {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "number" &&
    typeof record.batch_number === "number" &&
    typeof record.is_active === "boolean"
  );
}

export async function getTrainingBatches(): Promise<TrainingBatch[]> {
  try {
    const response = await axiosInstance.get<unknown>("/api/training-batches/");
    const payload = response.data as { data?: unknown } | null;
    if (!payload || !Array.isArray(payload.data)) {
      throw new Error("Respons daftar batch tidak sesuai format.");
    }
    const batches = payload.data.filter(isTrainingBatch);
    if (batches.length !== payload.data.length) {
      throw new Error("Respons daftar batch tidak sesuai format.");
    }
    return batches;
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

export async function createTrainingBatch(): Promise<TrainingBatch> {
  const response = await axiosInstance.post<unknown>("/api/training-batches/create", {});
  const payload = response.data as { data?: unknown } | null;
  if (!payload || !isTrainingBatch(payload.data)) {
    throw new Error("Respons batch baru tidak sesuai format.");
  }
  return payload.data;
}

export async function deleteTrainingBatch(batchId: number): Promise<void> {
  await axiosInstance.delete(`/api/training-batches/${batchId}`);
}
