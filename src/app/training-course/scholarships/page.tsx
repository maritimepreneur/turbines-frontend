"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Eye,
  GraduationCap,
  Loader2,
  LogIn,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import ScholarshipRegistrationModal from "@/components/training-course/ScholarshipRegistrationModal";
import {
  formatDateRange,
  formatRupiah,
  formatShortDate,
  getScholarshipTypeKey,
  getScholarships,
  type Scholarship,
} from "@/services/scholarshipService";
import { getTrainingBatches, type TrainingBatch } from "@/services/trainingBatchService";
import {
  getProgramBadgeClass,
  getTrainingPrograms,
  type ProgramIconKey,
  type TimelineItem,
  type TrainingProgram,
} from "@/services/trainingProgramService";
import { getMyTrainingCourseApplications } from "@/services/trainingCourseApplicantService";

const OFFICIAL_REFERENCE_URL = "https://maritimmuda.id/beasiswa-cbec19";

const OFFICIAL_BENEFITS = [
  "Pelatihan International Blue Economist Certification Training Course - Foundation Level bersertifikat senilai USD 199 pada 29 Desember 2026 secara online di Indonesia Blue Economy Center Indonesia, Jakarta.",
  "Ujian Sertifikasi Internasional sebagai Certified Blue Economist (CBEc) - Foundation Level oleh The Blue Economist International Association secara hibrid senilai USD 200.",
  "Keanggotaan The Blue Economist International Association senilai USD 70 - USD 100 pada 1 tahun pertama mulai 1 Februari 2027.",
  "Studi Lapangan Ekonomi Biru di Jakarta selama 2 hari 1 malam ke Kawasan Ekowisata Mangrove, Destinasi Wisata Bahari, Instansi Pemerintah, Industri Perikanan, Pelabuhan, Laboratorium Pengujian dan Sertifikasi Produk Kelautan dan Perikanan, serta Yayasan/Organisasi terkait Ekonomi Biru, pada Januari 2027.",
];

const OFFICIAL_ELIGIBILITY = [
  "WNI berusia 18-40 tahun.",
  "Membuat Kartu Tanda Anggota (e-KTA) Maritim Muda Nusantara secara gratis melalui website hub.maritimmuda.id (Diprioritaskan).",
  "Melakukan klik repost dan mention 3 orang teman pada kolom komentar postingan Beasiswa International Blue Economist Certification Training Course - Batch 19 di Instagram feed akun @maritimmuda.id.",
  "Mengisi formulir pendaftaran online.",
  "Mengikuti seluruh rangkaian proses seleksi beasiswa.",
];

const FOUNDATION_MODULES = [
  "Integrated Blue Economy and Ocean Governance",
  "Blue Industry and ESG Alignment",
  "Blue Ecosystem and Resources Valuation",
];

const SELECTION_TIMELINE: TimelineItem[] = [
  { label: "Pendaftaran Beasiswa", date: "8 - 14 Desember 2026" },
  { label: "Seleksi Berkas dan Esai", date: "13 - 16 Desember 2026" },
  { label: "Pengumuman Lolos ke Wawancara", date: "17 Desember 2026" },
  { label: "Wawancara", date: "19 - 21 Desember 2026" },
  { label: "Pengumuman Penerima Beasiswa", date: "22 Desember 2026" },
];

const TRAINING_TIMELINE: TimelineItem[] = [
  { label: "Pendaftaran Pelatihan Batch 19", date: "22 - 28 Desember 2026" },
  { label: "CBEc Training Course - Foundation Level", date: "29 Desember 2026" },
  { label: "CBEc Certification Exam - Foundation Level", date: "30 Desember 2026 - 10 Januari 2027" },
  { label: "Studi Lapangan (2H1M, Jakarta)", date: "19 - 20 Januari 2027" },
  { label: "Penerbitan Sertifikat Pelatihan & Kompetensi CBEc - Foundation Level", date: "21 Januari 2027" },
  { label: "CBEc Training & Exam - Specialization Level", date: "22 - 31 Januari 2027" },
  { label: "Penerbitan Sertifikat Pelatihan & Kompetensi CBEc - Specialization Level", date: "5 Februari 2027" },
];

const OFFICIAL_BATCH_19_TIERS = [
  { type: "fully", name: "Fully Funded", quota: 15, price: 0 },
  { type: "partial_a", name: "Partial Funded A", quota: 10, price: 1_299_900 },
  { type: "partial_b", name: "Partial Funded B", quota: 5, price: 1_799_900 },
] as const;

type DynamicBatchGroup = {
  label: string;
  items: Scholarship[];
  totalQuota: number;
  minPrice: number;
  maxPrice: number;
  startDate: string | null;
  endDate: string | null;
  referenceUrl: string | null;
};

type DetailModalState =
  | { kind: "scholarship"; scholarship: Scholarship }
  | { kind: "program"; program: TrainingProgram }
  | { kind: "batch"; batch: DynamicBatchGroup }
  | null;

function getProgramIcon(iconKey: ProgramIconKey | string | undefined) {
  switch (iconKey) {
    case "wrench":
      return Wrench;
    case "award":
      return Award;
    case "sparkles":
      return Sparkles;
    default:
      return GraduationCap;
  }
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function parseBatchNumber(
  label: string | null | undefined,
  fallback: number | null,
): number | null {
  if (!label) return fallback;
  const match = label.match(/\d+/);
  if (!match) return fallback;
  const parsed = Number(match[0]);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function getOfficialTierScholarship(
  items: Scholarship[],
  type: string,
  preferredBatchLabel: string,
): Scholarship | null {
  const matchingType = items.filter(
    (item) => getScholarshipTypeKey(item.type) === type,
  );
  const preferred = matchingType.find(
    (item) =>
      item.batch_label?.trim().toLowerCase() === preferredBatchLabel.toLowerCase(),
  );
  return (
    preferred ??
    matchingType.find(
      (item) => item.batch_label?.trim().toLowerCase() === "batch 19",
    ) ??
    null
  );
}

function replaceBatchLabel(name: string, batchLabel: string): string {
  return name.replace(/\bBatch\s+\d+\b/gi, batchLabel);
}

export default function ScholarshipsPage() {
  const [registrationTarget, setRegistrationTarget] = useState<{
    programName: string;
    batchNumber: number | null;
  } | null>(null);
  const [detailModal, setDetailModal] = useState<DetailModalState>(null);
  const [activeBatch, setActiveBatch] = useState<TrainingBatch | null>(null);
  const [batchError, setBatchError] = useState("");

  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [isLoadingScholarships, setIsLoadingScholarships] = useState(true);
  const [scholarshipError, setScholarshipError] = useState("");
  const [foundationRegistered, setFoundationRegistered] = useState(false);

  const loadData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setIsLoadingScholarships(true);
    try {
      const [batches, items, programRows, myApplications] = await Promise.all([
        getTrainingBatches().catch(() => [] as TrainingBatch[]),
        getScholarships(),
        getTrainingPrograms().catch(() => [] as TrainingProgram[]),
        getMyTrainingCourseApplications().catch(() => []),
      ]);
      setActiveBatch(batches.find((batch) => batch.is_active) ?? null);
      setBatchError("");

      const activeItems = items
        .filter((item) => item.status === "Active")
        .sort((a, b) => a.id - b.id);
      setScholarships(activeItems);
      setPrograms(programRows.filter((p) => p.is_active));
      setFoundationRegistered(
        myApplications.some((application) =>
          application.pendaftaran.toLowerCase().includes("foundation"),
        ),
      );
      setScholarshipError("");
    } catch (error: unknown) {
      console.error("Error syncing scholarship page:", error);
      setScholarshipError(
        getErrorMessage(error, "Gagal memuat data beasiswa aktif."),
      );
    } finally {
      setIsLoadingScholarships(false);
    }
  }, []);

  useEffect(() => {
    void loadData(true);

    const handleFocus = () => {
      void loadData(false);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void loadData(false);
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [loadData]);

  const displayBatchLabel = activeBatch
    ? `Batch ${activeBatch.batch_number}`
    : scholarships.find(
          (item) => item.batch_label?.trim().toLowerCase() === "batch 19",
        )?.batch_label ?? "Batch 19";

  const publicScholarshipTiers = useMemo(
    () =>
      OFFICIAL_BATCH_19_TIERS.map((tier) => ({
        ...tier,
        scholarship: (() => {
          const item = getOfficialTierScholarship(
            scholarships,
            tier.type,
            displayBatchLabel,
          );
          return item
            ? {
                ...item,
                name: replaceBatchLabel(item.name, displayBatchLabel),
                batch_label: displayBatchLabel,
              }
            : null;
        })(),
      })),
    [displayBatchLabel, scholarships],
  );

  const officialScholarshipIds = useMemo(
    () =>
      new Set(
        publicScholarshipTiers
          .map((tier) => tier.scholarship?.id)
          .filter((id): id is number => id !== undefined),
      ),
    [publicScholarshipTiers],
  );

  const dynamicBatches = useMemo<DynamicBatchGroup[]>(() => {
    const existingProgramKeys = new Set<string>();
    for (const p of programs) {
      if (p.name) existingProgramKeys.add(p.name.trim().toLowerCase());
      if (p.batch_label) existingProgramKeys.add(p.batch_label.trim().toLowerCase());
    }

    const map = new Map<string, Scholarship[]>();
    for (const item of scholarships) {
      if (officialScholarshipIds.has(item.id)) continue;
      const raw = (item.batch_label ?? "").trim();
      if (!raw) continue;
      const lower = raw.toLowerCase();
      const batchNumber = parseBatchNumber(raw, null);
      if (batchNumber === null || batchNumber <= 19 || existingProgramKeys.has(lower)) continue;
      const existing = map.get(raw) ?? [];
      existing.push(item);
      map.set(raw, existing);
    }

    return Array.from(map.entries())
      .map(([label, items]) => {
        const prices = items.map((i) => Number(i.price ?? 0));
        const totalQuota = items.reduce((sum, i) => sum + Number(i.quota ?? 0), 0);
        const startDates = items
          .map((i) => i.date)
          .filter(Boolean)
          .sort();
        const endDates = items
          .map((i) => i.end_date)
          .filter((d): d is string => Boolean(d))
          .sort();

        return {
          label,
          items,
          totalQuota,
          minPrice: Math.min(...prices),
          maxPrice: Math.max(...prices),
          startDate: startDates[0] ?? null,
          endDate: endDates[endDates.length - 1] ?? null,
          referenceUrl: items.find((i) => i.reference_url)?.reference_url ?? null,
        };
      })
      .sort((a, b) => {
        const numA = parseBatchNumber(a.label, 9999) ?? 9999;
        const numB = parseBatchNumber(b.label, 9999) ?? 9999;
        return numA - numB || a.label.localeCompare(b.label);
      });
  }, [officialScholarshipIds, programs, scholarships]);

  const headerReferenceUrl =
    publicScholarshipTiers.find((tier) => tier.scholarship?.reference_url)?.scholarship
      ?.reference_url ||
    OFFICIAL_REFERENCE_URL;

  const totalQuota = OFFICIAL_BATCH_19_TIERS.reduce(
    (sum, tier) => sum + tier.quota,
    0,
  );

  return (
    <div className="min-h-screen w-full max-w-full bg-[#f5f8fe] text-slate-900">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs text-slate-500 sm:text-sm">
            Training Course /{" "}
            <span className="font-medium text-slate-700">Scholarships</span>
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-950 sm:text-2xl lg:text-3xl">
            Beasiswa International Blue Economist Certification Training Course
          </h1>
          <p className="mt-1 text-xs leading-5 text-slate-600 sm:text-sm">
            Pilih salah satu dari tiga kategori resmi beasiswa {displayBatchLabel}. Klik{" "}
            <strong>Lihat Detail</strong> untuk info lengkap jadwal, fasilitas, syarat, dan modul.
          </p>
        </div>
        <span className="w-fit shrink-0 rounded-full bg-sky-100 px-3 py-1.5 text-xs font-medium text-sky-800 sm:py-2">
          {displayBatchLabel ? `${displayBatchLabel} · Pendaftaran Dibuka` : "Tidak ada batch aktif"}
        </span>
      </header>

      {batchError && (
        <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {batchError}
        </p>
      )}

      {/* Official scholarship categories for the active batch */}
      <section className="mb-7">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-950">
              Kategori Beasiswa {displayBatchLabel}
            </h2>
            {!isLoadingScholarships && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                {OFFICIAL_BATCH_19_TIERS.length} kategori · {totalQuota} kursi
              </span>
            )}
          </div>
          <a
            href={headerReferenceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline"
          >
            {displayBatchLabel ? `Sumber resmi ${displayBatchLabel}` : "Sumber resmi"}
            <ExternalLink size={12} />
          </a>
        </div>

        {scholarshipError && (
          <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {scholarshipError}
          </p>
        )}

        {isLoadingScholarships ? (
          <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            <Loader2 size={16} className="mr-2 animate-spin text-sky-700" />
            Memuat skema beasiswa aktif...
          </div>
        ) : (
          <>
            {/* Mobile cards (< md) */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {publicScholarshipTiers.map((tier) => {
                const item = tier.scholarship;
                const price = item ? Number(item.price) : tier.price;
                const quota = item ? item.quota ?? tier.quota : tier.quota;

                return (
                  <article
                    key={tier.type}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {tier.name}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {formatDateRange(
                            item?.date ?? "2026-12-29",
                            item?.end_date ?? "2027-02-05",
                          )}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                        {quota} kursi
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
                      <span className="text-[11px] text-slate-500">Biaya (All-in)</span>
                      <span className="text-sm font-bold text-sky-800">
                        {formatRupiah(price)}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {item ? (
                        <button
                          type="button"
                          onClick={() => setDetailModal({ kind: "scholarship", scholarship: item })}
                          className="inline-flex h-10 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <Eye size={13} />
                          Detail
                        </button>
                      ) : (
                        <a
                          href={OFFICIAL_REFERENCE_URL}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex h-10 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <ExternalLink size={13} />
                          Resmi
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setRegistrationTarget({
                            programName: item?.name ?? tier.name,
                            batchNumber:
                              activeBatch?.batch_number ??
                              parseBatchNumber(displayBatchLabel, 19),
                          })
                        }
                        className="inline-flex h-10 items-center justify-center gap-1 rounded-lg bg-sky-700 px-3 text-xs font-semibold text-white transition hover:bg-sky-800"
                      >
                        <LogIn size={13} />
                        Daftar
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Tablet / Desktop table (>= md) */}
            <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Skema Beasiswa</th>
                    <th className="px-4 py-2.5">Tipe</th>
                    <th className="px-4 py-2.5">Periode Program</th>
                    <th className="px-4 py-2.5">Biaya (All-in)</th>
                    <th className="px-4 py-2.5">Kuota</th>
                    <th className="px-4 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {publicScholarshipTiers.map((tier) => {
                    const item = tier.scholarship;
                    const price = item ? Number(item.price) : tier.price;
                    const quota = item ? item.quota ?? tier.quota : tier.quota;

                    return (
                      <tr key={tier.type} className="transition hover:bg-slate-50/70">
                        <td className="px-4 py-2.5">
                          <span className="block font-medium text-slate-900">
                            {tier.name}
                          </span>
                          <span className="mt-0.5 inline-block rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800">
                            {displayBatchLabel}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {tier.name}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-600">
                          {formatDateRange(
                            item?.date ?? "2026-12-29",
                            item?.end_date ?? "2027-02-05",
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5">
                          <span className="font-bold text-sky-800">
                            {formatRupiah(price)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-700">
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800">
                            {quota} kursi
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {item ? (
                              <button
                                type="button"
                                onClick={() => setDetailModal({ kind: "scholarship", scholarship: item })}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                              >
                                <Eye size={13} />
                                Lihat Detail
                              </button>
                            ) : (
                              <a
                                href={OFFICIAL_REFERENCE_URL}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                              >
                                <ExternalLink size={13} />
                                Detail Resmi
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setRegistrationTarget({
                                  programName: item?.name ?? tier.name,
                                  batchNumber:
                                    activeBatch?.batch_number ??
                                    parseBatchNumber(displayBatchLabel, 19),
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-sky-700 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-800"
                            >
                              <LogIn size={13} />
                              Daftar
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Program Tracks (from DB) + Dynamic Batch Cards */}
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-950">
              Pilih Jalur Program
            </h2>
            <p className="text-xs text-slate-500">
              Seluruh kartu &amp; detail dikelola oleh Admin (termasuk kartu batch baru seperti Batch 20, 21, dst.).
            </p>
          </div>
          {dynamicBatches.length > 0 && (
            <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-medium text-indigo-800">
              +{dynamicBatches.length} batch baru dari admin
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {programs.map((program) => {
            const Icon = getProgramIcon(program.icon_key);
            return (
              <article
                key={program.id}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-sky-200 hover:shadow-md sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-800">
                      <Icon size={18} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold leading-tight text-slate-950">
                        {program.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {program.duration || "—"} · Sisa {program.seats ?? 0} kursi
                      </p>
                    </div>
                  </div>
                  {program.level && (
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${getProgramBadgeClass(program.badge_color)}`}>
                      {program.level}
                    </span>
                  )}
                </div>

                {program.description && (
                  <p className="mt-3 text-xs leading-5 text-slate-600">
                    {program.description}
                  </p>
                )}

                {(program.highlights?.length ?? 0) > 0 && (
                  <ul className="mt-3 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/80 p-3">
                    {program.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2 text-xs leading-4 text-slate-700">
                        <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-sky-700" />
                        <span className="min-w-0 break-words">{highlight}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-auto grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setDetailModal({ kind: "program", program })}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Eye size={14} />
                    Lihat Detail
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRegistrationTarget({
                        programName: program.name,
                        batchNumber: parseBatchNumber(
                          program.batch_label,
                          activeBatch?.batch_number ?? null,
                        ),
                      })
                    }
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-sky-700 px-3 text-xs font-semibold text-white transition hover:bg-sky-800"
                  >
                    <LogIn size={14} />
                    Join {program.name}
                  </button>
                </div>
              </article>
            );
          })}

          {/* Dynamic Cards for New Batches (Batch 20, Batch 21, etc.) */}
          {dynamicBatches.map((batch) => {
            const firstItem = batch.items[0];
            const priceText =
              batch.minPrice === batch.maxPrice
                ? formatRupiah(batch.minPrice)
                : `${formatRupiah(batch.minPrice)} - ${formatRupiah(batch.maxPrice)}`;
            const highlights = firstItem?.benefits?.slice(0, 2) ?? [];

            return (
              <article
                key={batch.label}
                className="flex flex-col rounded-xl border border-indigo-200 bg-gradient-to-b from-indigo-50/50 via-white to-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow-md sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                      <Sparkles size={18} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold leading-tight text-slate-950">
                        {batch.label}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatDateRange(batch.startDate, batch.endDate)}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
                    Batch Baru
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-indigo-100 bg-indigo-50/50 p-2.5">
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium text-slate-500">Biaya (All-in)</p>
                    <p className="mt-0.5 truncate text-xs font-bold text-indigo-900">
                      {priceText}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium text-slate-500">Total Kuota</p>
                    <p className="mt-0.5 text-xs font-bold text-emerald-700">
                      {batch.totalQuota} kursi ({batch.items.length} skema)
                    </p>
                  </div>
                </div>

                <ul className="mt-3 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50/80 p-3">
                  {batch.items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between gap-2 text-xs text-slate-700">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <CheckCircle2 size={13} className="shrink-0 text-indigo-600" />
                        <span className="truncate font-medium">{item.name}</span>
                      </span>
                      <span className="shrink-0 font-semibold text-sky-800">
                        {formatRupiah(Number(item.price))}
                      </span>
                    </li>
                  ))}
                  {highlights.map((h) => (
                    <li key={h} className="flex items-start gap-1.5 text-[11px] leading-4 text-slate-500">
                      <CheckCircle2 size={12} className="mt-0.5 shrink-0 text-emerald-600" />
                      <span className="line-clamp-2">{h}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-auto grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setDetailModal({ kind: "batch", batch })}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-50"
                  >
                    <Eye size={14} />
                    Lihat Detail
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRegistrationTarget({
                        programName: firstItem?.name || batch.label,
                        batchNumber: parseBatchNumber(
                          batch.label,
                          activeBatch?.batch_number ?? null,
                        ),
                      })
                    }
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <LogIn size={14} />
                    Daftar {batch.label}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Complete Detail Modal */}
      {detailModal && (
        <DetailModal
          state={detailModal}
          scholarships={scholarships}
          batchLabel={displayBatchLabel}
          onClose={() => setDetailModal(null)}
          onJoin={(programName, batchLabelText) => {
            setDetailModal(null);
            setRegistrationTarget({
              programName,
              batchNumber: parseBatchNumber(
                batchLabelText,
                activeBatch?.batch_number ?? null,
              ),
            });
          }}
        />
      )}

      {registrationTarget && foundationRegistered && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4">
          <section className="w-full max-w-md rounded-xl bg-white p-6 text-center shadow-xl">
            <h2 className="text-lg font-semibold text-slate-900">Pendaftaran Foundation sudah digunakan</h2>
            <p className="mt-2 text-sm text-slate-600">
              Setiap akun hanya dapat mendaftar satu kali pada program Foundation. Anda tetap dapat mengikuti Specialization.
            </p>
            <button type="button" onClick={() => setRegistrationTarget(null)} className="mt-5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white">
              Tutup
            </button>
          </section>
        </div>
      )}
      {registrationTarget && !foundationRegistered && (
        <ScholarshipRegistrationModal
          programName={registrationTarget.programName}
          batchNumber={registrationTarget.batchNumber}
          onClose={() => setRegistrationTarget(null)}
        />
      )}
    </div>
  );
}

function DetailModal({
  state,
  scholarships,
  batchLabel,
  onClose,
  onJoin,
}: {
  state: NonNullable<DetailModalState>;
  scholarships: Scholarship[];
  batchLabel: string | null;
  onClose: () => void;
  onJoin: (programName: string, batchLabelText?: string | null) => void;
}) {
  const isScholarship = state.kind === "scholarship";
  const isBatch = state.kind === "batch";
  const s = isScholarship ? state.scholarship : null;
  const p = state.kind === "program" ? state.program : null;
  const b = isBatch ? state.batch : null;

  const firstBatchItem = b?.items[0] ?? null;
  const activeBatchText =
    p?.batch_label || b?.label || s?.batch_label || batchLabel || "Batch Terbaru";
  const programStartDate =
    p?.start_date ?? s?.date ?? b?.startDate ?? scholarships[0]?.date ?? null;
  const programEndDate =
    p?.end_date ?? s?.end_date ?? b?.endDate ?? scholarships[0]?.end_date ?? null;

  const modalItems = b ? b.items : scholarships;
  const isOfficialScholarship =
    isScholarship && getScholarshipTypeKey(s?.type ?? "") !== null;
  const tierRows = isOfficialScholarship
    ? OFFICIAL_BATCH_19_TIERS.map((tier) => {
        const item = getOfficialTierScholarship(
          scholarships,
          tier.type,
          activeBatchText,
        );
        return {
          name: tier.name,
          period: formatDateRange(
            item?.date ?? "2026-12-29",
            item?.end_date ?? "2027-02-05",
          ),
          quota: item ? item.quota ?? tier.quota : tier.quota,
          price: item ? Number(item.price) : tier.price,
        };
      })
    : modalItems.map((item) => ({
        name: item.name,
        period: formatDateRange(item.date, item.end_date),
        quota: item.quota ?? 0,
        price: Number(item.price),
      }));
  const benefits =
    p && (p.benefits?.length ?? 0) > 0
      ? p.benefits
      : s && (s.benefits?.length ?? 0) > 0
        ? s.benefits
        : firstBatchItem && (firstBatchItem.benefits?.length ?? 0) > 0
          ? firstBatchItem.benefits
          : OFFICIAL_BENEFITS;
  const eligibility =
    p && (p.eligibility?.length ?? 0) > 0
      ? p.eligibility
      : s && (s.eligibility?.length ?? 0) > 0
        ? s.eligibility
        : firstBatchItem && (firstBatchItem.eligibility?.length ?? 0) > 0
          ? firstBatchItem.eligibility
          : OFFICIAL_ELIGIBILITY.map((item) =>
              replaceBatchLabel(item, activeBatchText),
            );
  const modules =
    p && (p.modules?.length ?? 0) > 0 ? p.modules : FOUNDATION_MODULES;
  const selectionTimeline =
    p && (p.selection_timeline?.length ?? 0) > 0
      ? p.selection_timeline
      : SELECTION_TIMELINE;
  const trainingTimeline =
    p && (p.training_timeline?.length ?? 0) > 0
      ? p.training_timeline
      : TRAINING_TIMELINE.map((item) => ({
          ...item,
          label: replaceBatchLabel(item.label, activeBatchText),
        }));
  const refUrl =
    p?.reference_url || s?.reference_url || b?.referenceUrl || OFFICIAL_REFERENCE_URL;
  const isCustomBatch = activeBatchText.trim().toLowerCase() !== "batch 19";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 sm:p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-sky-700">
              {isScholarship
                ? s?.type
                : isBatch
                  ? `Batch Baru · ${b?.items.length} Skema Aktif`
                  : `Jalur Program · ${p?.level || "Umum"}`}
            </p>
            <h2 className="mt-0.5 truncate text-lg font-bold text-slate-950 sm:text-xl">
              {isScholarship ? s?.name : isBatch ? b?.label : `Program ${p?.name}`}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Beasiswa International Blue Economist Certification Training Course - {activeBatchText}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="shrink-0 rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-4 py-4 text-sm sm:px-6 sm:py-5">
          {/* Summary */}
          <div className="rounded-xl border border-sky-100 bg-sky-50/60 p-4 text-xs leading-5 text-slate-700">
            {p?.summary ? (
              <p className="whitespace-pre-line">{p.summary}</p>
            ) : (
              <>
                Maritim Muda Nusantara melalui <strong>Prestasi Hub Maritim Muda</strong> (Sentra Pemberdayaan Pemuda Bidang Kemaritiman Nasional yang diresmikan Kemenpora RI sejak 2023) menyediakan beasiswa bagi <strong>30 Anak Muda terbaik Indonesia</strong> mengikuti{" "}
                <strong>International Blue Economist Certification Training Course - {activeBatchText}</strong>{" "}
                oleh MaritimX Academy bekerja sama dengan Maritim Muda Nusantara dan Indonesia Blue Economy Center, disponsori oleh{" "}
                <strong>The Blue Economist International Association</strong>.
              </>
            )}
          </div>

          {/* Selected Scholarship Price Box */}
          {s && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Biaya Pendaftaran (All-in)</p>
                <p className="mt-1 text-base font-bold text-sky-800">
                  {formatRupiah(Number(s.price))}
                </p>
                {Number(s.discount) > 0 && (
                  <p className="text-[11px] text-slate-500">
                    <span className="line-through">{formatRupiah(Number(s.original_price))}</span>{" "}
                    <span className="font-semibold text-amber-700">(-{s.discount}%)</span>
                  </p>
                )}
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Kuota Penerima</p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {s.quota ?? 0} kursi
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Periode Program</p>
                <p className="mt-1 text-xs font-semibold text-slate-900">
                  {formatDateRange(s.date, s.end_date)}
                </p>
                <p className="mt-0.5 text-[11px] text-sky-700">{activeBatchText}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] text-slate-500">Kategori Peserta</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {s.category}
                </p>
              </div>
            </div>
          )}

          {/* Live Scholarship Tiers Table when opened from Program or Batch */}
          {(p || b || isOfficialScholarship) && tierRows.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-900">
                Kategori Beasiswa &amp; Biaya (All-in)
              </h3>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[460px] text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Kategori</th>
                      <th className="px-3 py-2 font-semibold">Periode</th>
                      <th className="px-3 py-2 font-semibold">Jumlah Penerima</th>
                      <th className="px-3 py-2 font-semibold">Biaya Pendaftaran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tierRows.map((item) => (
                      <tr key={item.name}>
                        <td className="px-3 py-2 font-medium text-slate-900">{item.name}</td>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                          {item.period}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-slate-700">{item.quota} orang</td>
                        <td className="whitespace-nowrap px-3 py-2 font-semibold text-sky-800">
                          {formatRupiah(item.price)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Benefits */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">
              Paket &amp; Fasilitas Beasiswa
            </h3>
            <ul className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              {benefits.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs leading-5 text-slate-700">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-600" />
                  <span className="min-w-0 break-words">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Eligibility */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">
              Persyaratan Penerima Beasiswa
            </h3>
            <ul className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              {eligibility.map((item) => (
                <li key={item} className="flex items-start gap-2 text-xs leading-5 text-slate-700">
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-sky-700" />
                  <span className="min-w-0 break-words">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Modules */}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">
              Modul Pelatihan
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {modules.map((mod, idx) => (
                <div
                  key={mod}
                  className="rounded-lg border border-slate-200 bg-white p-3 text-xs font-medium text-slate-800"
                >
                  <span className="text-[10px] font-semibold text-sky-700">
                    Modul {idx + 1}
                  </span>
                  <p className="mt-1 leading-snug">{mod}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Live Program Period from Admin / DB */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 sm:grid-cols-3">
            <div>
              <p className="text-[11px] font-medium text-sky-700">Batch Aktif (DB)</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{activeBatchText}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-sky-700">Tanggal Mulai Program</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">
                {formatShortDate(programStartDate)}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-medium text-sky-700">Tanggal Akhir Program</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">
                {formatShortDate(programEndDate)}
              </p>
            </div>
          </div>

          {/* Timelines */}
          <div className="space-y-2">
            {isCustomBatch && !(p && p.selection_timeline.length > 0) && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                Rincian tanggal di bawah adalah template jadwal referensi. Untuk <strong>{activeBatchText}</strong>, acuan periode utama mengikuti tanggal mulai &amp; akhir dari Admin di atas.
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-3.5">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <CalendarDays size={15} className="text-sky-700" />
                  Tanggal Penting Seleksi
                </h3>
                <dl className="space-y-1.5 text-xs">
                  {selectionTimeline.map((row) => (
                    <div key={`${row.label}-${row.date}`} className="flex flex-col gap-0.5 border-b border-slate-100 pb-1.5 last:border-0 last:pb-0 sm:flex-row sm:justify-between sm:gap-2">
                      <dt className="text-slate-600">{row.label}</dt>
                      <dd className="shrink-0 font-medium text-slate-900 sm:text-right">{row.date}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="rounded-lg border border-slate-200 p-3.5">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <CalendarDays size={15} className="text-emerald-700" />
                  Pelatihan &amp; Sertifikasi
                </h3>
                <dl className="space-y-1.5 text-xs">
                  {trainingTimeline.map((row) => (
                    <div key={`${row.label}-${row.date}`} className="flex flex-col gap-0.5 border-b border-slate-100 pb-1.5 last:border-0 last:pb-0 sm:flex-row sm:justify-between sm:gap-2">
                      <dt className="text-slate-600">{row.label}</dt>
                      <dd className="shrink-0 font-medium text-slate-900 sm:text-right">{row.date}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <a
            href={refUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:underline"
          >
            Buka halaman resmi maritimmuda.id
            <ExternalLink size={13} />
          </a>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Tutup
            </button>
            {p ? (
              <button
                type="button"
                onClick={() => onJoin(p.name, p.batch_label)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-800"
              >
                <LogIn size={14} />
                Join {p.name}
              </button>
            ) : b ? (
              <button
                type="button"
                onClick={() => onJoin(firstBatchItem?.name || b.label, b.label)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                <LogIn size={14} />
                Daftar {b.label}
              </button>
            ) : s ? (
              <button
                type="button"
                onClick={() => onJoin(s.name, s.batch_label)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-800"
              >
                <LogIn size={14} />
                Daftar {s.batch_label ? `(${s.batch_label})` : ""}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
