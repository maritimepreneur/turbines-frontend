"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  GraduationCap,
  X,
} from "lucide-react";
import { useActiveTrainingBatch } from "@/hooks/useActiveTrainingBatch";
import {
  getMyTrainingCourseApplications,
  type FormDataApplicant,
} from "@/services/trainingCourseApplicantService";

type ProgressStep = {
  title: string;
  detail: string;
  complete: boolean;
  current: boolean;
};

const programDetails: Record<
  string,
  { level: string; duration: string; scholarship: string; description: string }
> = {
  Foundation: {
    level: "Pemula / Dasar",
    duration: "8 Minggu",
    scholarship: "Beasiswa Penuh",
    description:
      "Cocok untuk mahasiswa yang baru memulai dari dasar konsep teknik, logika sistem, dan fundamental operasi.",
  },
  Specialization: {
    level: "Menengah / Lanjutan",
    duration: "10 Minggu",
    scholarship: "Beasiswa prestasi hingga 100%",
    description:
      "Untuk mahasiswa yang sudah memahami dasar dan ingin mendalami topik spesifik seperti PLC, turbin, atau diagnostik.",
  },
  Executive: {
    level: "Mahir / Profesional",
    duration: "6 Minggu",
    scholarship: "Co-funding beasiswa mitra industri",
    description:
      "Dirancang untuk mahasiswa tingkat akhir berprestasi atau praktisi muda dengan fokus manajemen proyek dan kepemimpinan teknis.",
  },
};

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return `${date.toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  })} WIB`;
}

function getProgressSteps(application: FormDataApplicant): ProgressStep[] {
  const status = application.status.trim().toLowerCase();
  const resultKnown =
    status === "done" ||
    application.selection_status?.trim().toLowerCase() === "ineligible";
  const documentsVerified =
    ["invited", "scheduled", "done", "eligible"].includes(status) ||
    application.selection_status?.trim().toLowerCase() === "eligible";
  const interviewStage = ["invited", "scheduled"].includes(status);
  const interviewDate = formatDateTime(application.interview_datetime);

  return [
    {
      title: "Pilih Jalur",
      detail: `${application.pendaftaran} dipilih · ${formatDate(application.timestamp)}`,
      complete: true,
      current: false,
    },
    {
      title: "Data Diri & Berkas",
      detail: documentsVerified
        ? "Data dan berkas terverifikasi"
        : "Pendaftaran diterima · menunggu verifikasi",
      complete: documentsVerified || resultKnown,
      current: !documentsVerified && !resultKnown,
    },
    {
      title: "Interview",
      detail: resultKnown
        ? "Tahap interview selesai"
        : application.interview_datetime
          ? `Jadwal ${interviewDate}${application.interviewer_name ? ` · ${application.interviewer_name}` : ""}`
          : interviewStage
            ? "Menunggu jadwal interview"
            : "Menunggu tahap interview",
      complete: resultKnown,
      current: interviewStage && !resultKnown,
    },
    {
      title: "Pengumuman Hasil",
      detail: resultKnown
        ? application.selection_status?.trim().toLowerCase() === "ineligible"
          ? "Hasil seleksi: belum lolos"
          : "Hasil seleksi telah tersedia"
        : "Menunggu hasil seleksi",
      complete: resultKnown,
      current: false,
    },
  ];
}

function statusLabel(application: FormDataApplicant) {
  if (application.selection_status?.trim().toLowerCase() === "ineligible") {
    return "Tidak Lolos";
  }
  const status = application.status.trim().toLowerCase();
  if (status === "done") return "Selesai";
  if (status === "scheduled") return "Interview Terjadwal";
  if (status === "invited") return "Undangan Seleksi";
  if (status === "eligible") return "Lolos Verifikasi";
  return "Menunggu Verifikasi";
}

function ApplicationDetailsDialog({
  application,
  onClose,
}: {
  application: FormDataApplicant;
  onClose: () => void;
}) {
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const sections = [
    {
      title: "Program & pendaftaran",
      fields: [
        ["Jalur beasiswa", application.pendaftaran],
        ["Batch pendaftaran", `Batch ${application.batch_number}`],
        ["Tanggal pendaftaran", formatDate(application.timestamp)],
        ["Status seleksi", statusLabel(application)],
      ],
    },
    {
      title: "Data diri & kontak",
      fields: [
        ["Nama lengkap", application.nama_lengkap],
        ["Email aktif", application.email_aktif],
        ["Nomor WhatsApp", application.nomor_whatsapp],
        ["Nomor telepon", application.nomor_telepon],
        ["NIM", application.nim],
        ["NIK", application.nik],
        ["Tempat lahir", application.tempat_lahir],
        ["Tanggal lahir", application.tanggal_lahir],
        ["Jenis kelamin", application.jenis_kelamin],
        ["Agama", application.agama],
        ["Kewarganegaraan", application.kewarganegaraan],
      ],
    },
    {
      title: "Alamat & pendidikan",
      fields: [
        ["Alamat sesuai KTP", application.alamat_ktp],
        ["Alamat domisili", application.domisili],
        ["Pendidikan terakhir", application.jenjang_pendidikan],
        ["Institusi pendidikan", application.instansi_pendidikan_akhir],
        ["Program studi", application.prodi],
        ["Status pendidikan", application.status_pendidikan],
        ["Asal instansi", application.asal_instansi],
      ],
    },
    {
      title: "Dokumen & interview",
      fields: [
        ["Nama file CV", application.cv_filename],
        ["Esai motivasi", application.esai_motivasi],
        ["Jadwal interview", formatDateTime(application.interview_datetime)],
        ["Pewawancara", application.interviewer_name],
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-3 sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="my-application-title"
        className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-4 shadow-2xl sm:p-6"
      >
        <header className="mb-5 flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h2
              id="my-application-title"
              className="text-xl font-semibold text-slate-950"
            >
              Data Pendaftaran Saya
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Data sesuai formulir yang Anda kirimkan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup data pendaftaran"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </header>

        <div className="space-y-5">
          {sections.map((section) => (
            <section key={section.title}>
              <h3 className="mb-3 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-800">
                {section.title}
              </h3>
              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {section.fields.map(([label, value]) => (
                  <div key={label} className="min-w-0">
                    <dt className="text-sm text-slate-500">{label}</dt>
                    <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm font-medium text-slate-800">
                      {value || "—"}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function ScholarshipApplicantDashboard() {
  const { activeBatch, error: batchError, isLoading: isBatchLoading } =
    useActiveTrainingBatch();
  const [applications, setApplications] = useState<FormDataApplicant[]>([]);
  const [isApplicationLoading, setIsApplicationLoading] = useState(true);
  const [applicationError, setApplicationError] = useState("");
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    getMyTrainingCourseApplications()
      .then((records) => {
        if (isMounted) setApplications(records);
      })
      .catch((error: unknown) => {
        console.error("Error loading my scholarship applications:", error);
        if (!isMounted) return;
        setApplicationError(
          error instanceof Error
            ? error.message
            : "Gagal memuat data pendaftaran.",
        );
      })
      .finally(() => {
        if (isMounted) setIsApplicationLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const application = applications[0] ?? null;
  const program = application ? programDetails[application.pendaftaran] : null;
  const progressSteps = useMemo(
    () => (application ? getProgressSteps(application) : []),
    [application],
  );
  const completedSteps = progressSteps.filter((step) => step.complete).length;
  const currentStep = progressSteps.findIndex((step) => step.current);
  const applicationStatus = application ? statusLabel(application) : "";
  const hasInterviewSchedule = Boolean(application?.interview_datetime);

  return (
    <div className="min-h-[calc(100dvh-5rem)] bg-[#f5f8fe] text-slate-900">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-slate-500">
            Training Course /{" "}
            <span className="font-medium text-slate-700">Dashboard</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Progress Pendaftaran Beasiswa
          </h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            Pantau status pendaftaran, kelengkapan berkas, dan jadwal seleksi
            untuk jalur yang Anda pilih.
          </p>
        </div>
        <span
          aria-live="polite"
          className="rounded-full bg-sky-100 px-3 py-2 text-sm font-medium text-sky-800"
        >
          {isBatchLoading
            ? "Memuat batch..."
            : activeBatch
              ? `Batch ${activeBatch.batch_number} · Pendaftaran Dibuka`
              : batchError
                ? "Batch gagal dimuat"
                : "Tidak ada batch aktif"}
        </span>
      </header>

      {batchError && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {batchError}
        </p>
      )}
      {applicationError && (
        <p
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
        >
          {applicationError}
        </p>
      )}

      {isApplicationLoading ? (
        <section
          aria-live="polite"
          className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm"
        >
          Memuat data pendaftaran...
        </section>
      ) : applicationError ? null : !application ? (
        <section className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center shadow-sm">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
            <GraduationCap size={24} />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-slate-950">
            Anda belum mendaftar di program beasiswa apapun
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">
            Pilih jalur beasiswa dan lengkapi formulir pendaftaran untuk melihat
            progress seleksi Anda di sini.
          </p>
          <Link
            href="/training-course/scholarships"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-900"
          >
            Pilih Program Beasiswa
          </Link>
        </section>
      ) : (
        <>
          <section
            aria-label="Program yang diikuti"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
                  <GraduationCap size={22} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-950">
                      Jalur {application.pendaftaran}
                    </h2>
                    {program && (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-800">
                        {program.level}
                      </span>
                    )}
                    <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-sky-800">
                      {application.status === "Done"
                        ? "Tahap 4 dari 4"
                        : `Tahap ${currentStep >= 0 ? currentStep + 1 : completedSteps} dari 4`}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">
                    ID Pendaftaran:{" "}
                    <span className="font-medium text-slate-700">
                      {application.id}
                    </span>
                    {" · "}Batch {application.batch_number}
                    {program ? ` · ${program.duration}` : ""}
                    {program ? ` · ${program.scholarship}` : ""}
                  </p>
                </div>
              </div>
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                Status:{" "}
                <span className="font-medium text-slate-800">
                  {applicationStatus}
                </span>
              </span>
            </div>

            <ol className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {progressSteps.map((step, index) => (
                <li
                  key={step.title}
                  className={`flex min-w-0 items-start gap-3 rounded-xl border p-3 ${
                    step.current
                      ? "border-sky-700 bg-white ring-1 ring-sky-700"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      step.complete
                        ? "bg-emerald-100 text-emerald-800"
                        : step.current
                          ? "bg-sky-700 text-white"
                          : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {step.complete ? <Check size={15} /> : index + 1}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900">
                      {step.title}
                    </span>
                    <span className="mt-0.5 block text-sm leading-5 text-slate-500">
                      {step.detail}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>

          <div className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(17rem,1fr)]">
            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
                <div>
                  <h2 className="font-semibold text-slate-950">
                    Checklist Kelengkapan Pendaftaran
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Status mengikuti proses pendaftaran dan pipeline seleksi.
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-sky-100 px-3 py-1.5 text-sm font-medium text-sky-800">
                  {completedSteps} / 4 Selesai
                </span>
              </div>
              <ul className="divide-y divide-slate-100">
                {progressSteps.map((step, index) => {
                  const Icon = step.complete
                    ? CheckCircle2
                    : index === 2
                      ? CalendarDays
                      : Clock3;
                  const itemStatus = step.complete
                    ? "Lengkap"
                    : step.current
                      ? "Dalam Proses"
                      : "Menunggu";
                  const itemStyle = step.complete
                    ? "bg-emerald-100 text-emerald-800"
                    : step.current
                      ? "bg-sky-100 text-sky-800"
                      : "bg-slate-100 text-slate-700";

                  return (
                    <li
                      key={step.title}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <Icon
                          size={18}
                          className={`mt-0.5 shrink-0 ${
                            step.complete
                              ? "text-emerald-700"
                              : step.current
                                ? "text-sky-700"
                                : "text-slate-500"
                          }`}
                        />
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900">
                            {index === 0
                              ? `Pendaftaran Jalur ${application.pendaftaran}`
                              : step.title}
                          </h3>
                          <p className="mt-0.5 text-sm leading-5 text-slate-500">
                            {step.detail}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`ml-8 shrink-0 rounded-full px-2.5 py-1 text-xs font-medium sm:ml-0 ${itemStyle}`}
                      >
                        {itemStatus}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-1">
              <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-sky-800">
                      Agenda Terdekat
                    </p>
                    <h2 className="mt-1 font-semibold text-slate-950">
                      {hasInterviewSchedule
                        ? "Sesi Interview Teknis"
                        : "Belum Ada Jadwal Interview"}
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                    {hasInterviewSchedule ? "Terjadwal" : "Menunggu"}
                  </span>
                </div>
                <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                  {hasInterviewSchedule ? (
                    <dl className="flex flex-wrap justify-between gap-x-3 gap-y-1">
                      <div className="flex w-full flex-wrap justify-between gap-x-3 gap-y-1">
                        <dt className="text-slate-500">Tanggal &amp; Waktu</dt>
                        <dd className="font-medium text-slate-800">
                          {formatDateTime(application.interview_datetime)}
                        </dd>
                      </div>
                      <div className="flex w-full flex-wrap justify-between gap-x-3 gap-y-1">
                        <dt className="text-slate-500">Pewawancara</dt>
                        <dd className="font-medium text-slate-800">
                          {application.interviewer_name || "Belum ditentukan"}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="text-slate-600">
                      Jadwal interview akan muncul di sini setelah ditentukan
                      oleh tim seleksi.
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsDetailsOpen(true)}
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-sky-800 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2"
                >
                  Lihat Data Pendaftaran Saya
                </button>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-slate-950">
                      Detail Jalur Dipilih
                    </h2>
                    <p className="mt-2 text-sm leading-5 text-slate-600">
                      {program?.description ??
                        "Informasi detail jalur ini belum tersedia."}
                    </p>
                  </div>
                  <Link
                    href="/training-course/scholarships"
                    className="shrink-0 text-sm font-medium text-sky-800 hover:underline"
                  >
                    Lihat Semua Jalur
                  </Link>
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <dt className="text-slate-500">Durasi</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {program?.duration ?? "—"}
                    </dd>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <dt className="text-slate-500">Skema Beasiswa</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {program?.scholarship ?? "—"}
                    </dd>
                  </div>
                </dl>
              </section>
            </div>
          </div>
        </>
      )}

      {isDetailsOpen && application && (
        <ApplicationDetailsDialog
          application={application}
          onClose={() => setIsDetailsOpen(false)}
        />
      )}
    </div>
  );
}
