"use client";

import { useState } from "react";
import axios from "axios";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  Link2,
  RefreshCw,
  X,
} from "lucide-react";
import {
  type GoogleFormApplicant,
} from "@/services/googleFormResponseService";
import { useGoogleFormResponses } from "@/hooks/useGoogleFormResponses";

const mainFormUrl =
  "https://docs.google.com/forms/d/e/1FAIpQLSe1R72n-tRVSiwYawfC9Z0_p3pbnd5SVMEZp9S1oaet7F8wIA/viewform?usp=dialog";

function formatSubmittedAt(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value || "-"
    : date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

export default function GformPage() {
  const {
    data,
    error,
    isPending,
    isFetching,
    dataUpdatedAt,
    refetch,
  } = useGoogleFormResponses();
  const [copiedId, setCopiedId] = useState<string | number | null>(null);
  const [notice, setNotice] = useState("");
  const [selectedApplicant, setSelectedApplicant] = useState<GoogleFormApplicant | null>(null);
  const applicants = data?.applicants ?? [];
  const totalResponses = data?.totalResponses ?? null;
  const currentMainFormUrl = data?.form.url ?? mainFormUrl;
  const formTitle = data?.form.title ?? "Formulir Utama Pendaftaran Batch 20";
  const responsesLoading = isPending || isFetching;
  const responsesError = error
    ? axios.isAxiosError<{ message?: string }>(error)
      ? error.response?.data?.message ?? error.message
      : error instanceof Error
        ? error.message
        : "Respons Google Forms gagal dimuat."
    : "";

  const copyLink = async (url: string, id: string | number) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setNotice("Link berhasil disalin.");
      window.setTimeout(() => setCopiedId(null), 2000);
      window.setTimeout(() => setNotice(""), 3000);
    } catch (error) {
      console.error("Unable to copy Google Form link:", error);
      setNotice("Link tidak dapat disalin. Periksa izin clipboard browser.");
    }
  };

  const previewForm = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="min-h-screen bg-[#f5f8fe] text-slate-900">
      <header className="mb-5">
        <p className="text-sm text-slate-500">
          Training Course / <span className="font-medium text-slate-700">Gform</span>
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          Google Form Intake &amp; Sync
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pantau respons pendaftaran Batch 12 yang dibaca langsung dari Google Forms.
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
              <Link2 size={20} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-slate-950 sm:text-lg">
                  {formTitle}
                </h2>
              </div>
              <p className="mt-1 break-all font-mono text-xs text-slate-600">{currentMainFormUrl}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 lg:justify-end">
            <button
              type="button"
              onClick={() => copyLink(currentMainFormUrl, "main")}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              {copiedId === "main" ? <Check size={14} /> : <Copy size={14} />}
              {copiedId === "main" ? "Tersalin" : "Salin Link"}
            </button>
            <button
              type="button"
              onClick={() => previewForm(currentMainFormUrl)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <ExternalLink size={14} />
              Pratinjau Form
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Total Respons Masuk</p>
            <p className="mt-1 text-xl font-semibold text-slate-950">
              {isPending && totalResponses === null
                ? "Memuat..."
                : totalResponses === null
                  ? "—"
                  : totalResponses}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Applicant Ditampilkan</p>
            <p className="mt-1 text-xl font-semibold text-sky-800">{applicants.length}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Terakhir Diperbarui</p>
            <p className="mt-1 text-xl font-semibold text-slate-950">
              {dataUpdatedAt
                ? new Date(dataUpdatedAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
                : "Belum disinkronkan"}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-slate-950">Daftar Applicant dari Google Form</h2>
              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                Data Google Forms
              </span>
            </div>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={responsesLoading}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={14} className={responsesLoading ? "animate-spin" : ""} />
              Perbarui Respons
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Respons ditarik dari Google Forms API melalui backend.
          </p>
          {responsesError && (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              Gagal memuat respons: {responsesError}
            </p>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[950px] border-collapse text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600">
              <tr>
                <th className="px-5 py-3 font-medium sm:px-6">Applicant</th>
                <th className="px-5 py-3 font-medium sm:px-6">Email</th>
                <th className="px-5 py-3 font-medium sm:px-6">WhatsApp</th>
                <th className="px-5 py-3 font-medium sm:px-6">Jalur Beasiswa</th>
                <th className="px-5 py-3 font-medium sm:px-6">Tanggal Daftar</th>
                <th className="px-5 py-3 font-medium sm:px-6">Detail</th>
              </tr>
            </thead>
            <tbody>
              {applicants.map((applicant) => (
                <tr
                  key={applicant.id}
                  className="border-t border-slate-100 transition hover:bg-slate-50/60"
                >
                  <td className="px-5 py-4 sm:px-6">
                    <p className="font-medium text-slate-900">{applicant.name}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-600 sm:px-6">
                    {applicant.email}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600 sm:px-6">
                    {applicant.whatsapp}
                  </td>
                  <td className="px-5 py-4 text-slate-600 sm:px-6">
                    {applicant.program}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-slate-600 sm:px-6">
                    {formatSubmittedAt(applicant.submittedAt)}
                  </td>
                  <td className="px-5 py-4 sm:px-6">
                    <button
                      type="button"
                      onClick={() => setSelectedApplicant(applicant)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 transition hover:bg-sky-100"
                    >
                      <Eye size={14} />
                      Lihat Form
                    </button>
                  </td>
                </tr>
              ))}
              {responsesLoading && applicants.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    Memuat respons Google Forms...
                  </td>
                </tr>
              )}
              {!responsesLoading && applicants.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    {responsesError
                      ? "Data belum dapat ditampilkan sampai koneksi Google Forms berhasil."
                      : "Belum ada respons pada Google Form ini."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedApplicant && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedApplicant(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="applicant-details-title"
            className="max-h-[85vh] w-full max-w-2xl overflow-hidden rounded-xl bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="applicant-details-title" className="text-lg font-semibold text-slate-950">
                  Jawaban Formulir Applicant
                </h2>
                <p className="mt-1 text-sm text-slate-600">{selectedApplicant.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
                aria-label="Tutup detail applicant"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <X size={18} />
              </button>
            </div>
            <div className="max-h-[calc(85vh-76px)] overflow-y-auto px-5 py-4">
              <div className="mb-4 grid gap-3 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <p><span className="font-medium text-slate-700">Email:</span> {selectedApplicant.email || "-"}</p>
                <p><span className="font-medium text-slate-700">WhatsApp:</span> {selectedApplicant.whatsapp || "-"}</p>
                <p><span className="font-medium text-slate-700">Jalur:</span> {selectedApplicant.program || "-"}</p>
                <p><span className="font-medium text-slate-700">Dikirim:</span> {formatSubmittedAt(selectedApplicant.submittedAt)}</p>
              </div>
              <div className="space-y-3">
                {selectedApplicant.answers.map((answer, index) => (
                  <div key={`${selectedApplicant.id}-${index}`} className="rounded-lg border border-slate-200 p-3">
                    <p className="text-xs font-medium text-slate-500">{answer.question}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">
                      {answer.value || "-"}
                    </p>
                  </div>
                ))}
                {selectedApplicant.answers.length === 0 && (
                  <p className="py-6 text-center text-sm text-slate-500">
                    Tidak ada detail jawaban pada respons ini.
                  </p>
                )}
              </div>
              {selectedApplicant.formUrl && (
                <a
                  href={selectedApplicant.formUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-sky-800 hover:text-sky-900"
                >
                  <ExternalLink size={15} />
                  Buka Google Form
                </a>
              )}
            </div>
          </section>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 shadow-lg"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
