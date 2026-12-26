"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  getTrainingBatches,
  type TrainingBatch,
} from "@/services/trainingBatchService";

export function useActiveTrainingBatch() {
  const [activeBatch, setActiveBatch] = useState<TrainingBatch | null>(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    getTrainingBatches()
      .then((batches) => {
        if (!isMounted) return;
        setActiveBatch(batches.find((batch) => batch.is_active) ?? null);
        setError("");
      })
      .catch((batchError: unknown) => {
        console.error("Error loading active training batch:", batchError);
        if (!isMounted) return;
        setError(
          axios.isAxiosError<{ message?: string }>(batchError)
            ? batchError.response?.data?.message || "Gagal memuat batch aktif."
            : batchError instanceof Error
              ? batchError.message
              : "Gagal memuat batch aktif.",
        );
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return { activeBatch, error, isLoading };
}
