"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import {
  Award,
  CheckCircle2,
  GraduationCap,
  LogIn,
  Wrench,
} from "lucide-react";
import ScholarshipRegistrationModal from "@/components/training-course/ScholarshipRegistrationModal";
import { getTrainingBatches, type TrainingBatch } from "@/services/trainingBatchService";

const programs = [
  {
    name: "Foundation",
    duration: "8 Minggu",
    seats: 7,
    level: "Pemula / Dasar",
    description:
      "Cocok untuk mahasiswa yang baru memulai dari dasar konsep teknik, logika sistem, dan fundamental operasi.",
    benefits: [
      "Belum perlu pengalaman praktik lapangan",
      "Fokus penguasaan dasar teori & simulasi",
      "Beasiswa penuh tersedia (kuota 25 kursi)",
    ],
    icon: GraduationCap,
    badgeClass: "bg-emerald-100 text-emerald-800",
  },
  {
    name: "Specialization",
    duration: "10 Minggu",
    seats: 6,
    level: "Menengah / Lanjutan",
    description:
      "Untuk mahasiswa yang sudah memahami dasar dan ingin mendalami topik spesifik seperti PLC, turbin, atau diagnostik.",
    benefits: [
      "Sudah menguasai konsep dasar teknik",
      "Fokus studi kasus industri & proyek lab",
      "Beasiswa prestasi hingga 100% (kuota 20 kursi)",
    ],
    icon: Wrench,
    badgeClass: "bg-sky-100 text-sky-800",
  },
  {
    name: "Executive",
    duration: "6 Minggu",
    seats: 4,
    level: "Mahir / Profesional",
    description:
      "Dirancang untuk mahasiswa tingkat akhir berprestasi atau praktisi muda dengan fokus manajemen proyek dan kepemimpinan teknis.",
    benefits: [
      "Memiliki pengalaman proyek atau organisasi teknis",
      "Fokus strategi operasi, audit, dan leadership",
      "Co-funding beasiswa mitra industri (kuota 10 kursi)",
    ],
    icon: Award,
    badgeClass: "bg-slate-100 text-slate-700",
  },
];

export default function ScholarshipsPage() {
  const [selectedProgram, setSelectedProgram] = useState<string | null>(null);
  const [activeBatch, setActiveBatch] = useState<TrainingBatch | null>(null);
  const [batchError, setBatchError] = useState("");

  useEffect(() => {
    let isMounted = true;
    getTrainingBatches()
      .then((batches) => {
        if (isMounted) {
          setActiveBatch(batches.find((batch) => batch.is_active) ?? null);
          setBatchError("");
        }
      })
      .catch((error: unknown) => {
        console.error("Error loading active scholarship batch:", error);
        if (isMounted) {
          setBatchError(
            axios.isAxiosError<{ message?: string }>(error)
              ? error.response?.data?.message || "Gagal memuat batch aktif."
              : error instanceof Error
                ? error.message
                : "Gagal memuat batch aktif.",
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f5f8fe] text-slate-900">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">
            Training Course / <span className="font-medium text-slate-700">Scholarships</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Pilih Jalur Program &amp; Beasiswa
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Mahasiswa dapat memilih dan bergabung ke jalur pelatihan yang sesuai dengan tingkat kemampuan saat ini.
          </p>
        </div>
        <span className="rounded-full bg-sky-100 px-3 py-2 text-xs font-medium text-sky-800">
          {activeBatch ? `Batch ${activeBatch.batch_number} · Pendaftaran Dibuka` : "Tidak ada batch aktif"}
        </span>
      </header>

      {batchError && (
        <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {batchError}
        </p>
      )}

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {programs.map((program) => {
          const Icon = program.icon;
          return (
            <article
              key={program.name}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-sky-200 hover:shadow-md sm:p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
                    <Icon size={20} />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold leading-tight text-slate-950">
                      {program.name}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {program.duration} · Sisa {program.seats} kursi
                    </p>
                  </div>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${program.badgeClass}`}>
                  {program.level}
                </span>
              </div>

              <p className="mt-4 min-h-[48px] text-sm leading-6 text-slate-600">
                {program.description}
              </p>

              <ul className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-slate-50/80 p-4">
                {program.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2 text-xs leading-5 text-slate-700">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-sky-700" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedProgram(program.name)}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 text-sm font-semibold text-white transition hover:bg-sky-800 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2"
                >
                  <LogIn size={16} />
                  Join {program.name}
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {selectedProgram && (
        <ScholarshipRegistrationModal
          programName={selectedProgram}
          batchNumber={activeBatch?.batch_number ?? null}
          onClose={() => setSelectedProgram(null)}
        />
      )}
    </div>
  );
}
