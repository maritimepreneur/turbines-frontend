"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Eye, X } from "lucide-react";
import axiosInstance from "@/lib/axios";
import { useAuth } from "@/contexts/AuthContext";

type Props = {
  applicantId: number;
  cvFilename?: string | null;
  legacyLink?: string | null;
};

function getLegacyDriveUrl(value: string) {
  try {
    const url = new URL(value);
    if (
      url.protocol === "https:" &&
      ["drive.google.com", "docs.google.com"].includes(url.hostname)
    ) {
      return url.href;
    }
  } catch {
    return null;
  }
  return null;
}

export default function ApplicantCvPreview({
  applicantId,
  cvFilename,
  legacyLink,
}: Props) {
  const { user } = useAuth();
  const canViewCv = ["ADMIN", "HR"].includes(user?.role.toUpperCase() ?? "");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const viewCv = async () => {
    setError("");

    if (!cvFilename && legacyLink) {
      const url = getLegacyDriveUrl(legacyLink);
      if (!url) {
        setError("Link CV lama tidak valid.");
        return;
      }
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    if (!cvFilename) return;

    setIsLoading(true);
    try {
      const response = await axiosInstance.get<Blob>(
        `/api/formdata/${applicantId}/cv`,
        { responseType: "blob" },
      );
      setPreviewUrl(URL.createObjectURL(response.data));
    } catch {
      setError("CV tidak dapat dimuat. Coba muat ulang halaman.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!cvFilename && !legacyLink) {
    return <span className="text-slate-500">Belum diisi</span>;
  }

  if (!canViewCv) {
    return <span className="text-slate-500">CV tersedia untuk Admin/HR</span>;
  }

  return (
    <>
      <div>
        <button
          type="button"
          onClick={() => void viewCv()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-md bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 disabled:cursor-wait disabled:opacity-60"
        >
          <Eye size={14} />
          {isLoading ? "Memuat..." : "Lihat CV"}
        </button>
        {cvFilename && (
          <p className="mt-1 text-[11px] text-slate-500">{cvFilename}</p>
        )}
        {error && (
          <p role="alert" className="mt-1 text-xs text-rose-600">
            {error}
          </p>
        )}
      </div>

      {previewUrl && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/70 p-2 sm:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cv-preview-title"
            className="flex h-[94dvh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl sm:h-[92vh]"
          >
            <header className="flex min-w-0 items-center justify-between gap-2 border-b px-3 py-3 sm:gap-3 sm:px-4">
              <h2 id="cv-preview-title" className="min-w-0 truncate text-sm font-semibold text-slate-900">
                {cvFilename || "Curriculum Vitae"}
              </h2>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Buka CV di tab baru"
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-50"
                >
                  <ExternalLink size={14} />
                    <span className="hidden sm:inline">Buka tab baru</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewUrl(null)}
                  aria-label="Tutup preview CV"
                  className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>
            </header>
            <iframe
              src={previewUrl}
              title={cvFilename || "Curriculum Vitae"}
              className="min-h-0 flex-1 bg-slate-100"
            />
          </section>
        </div>
      )}
    </>
  );
}
