"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  SCHOLARSHIP_CATEGORY_OPTIONS,
  SCHOLARSHIP_TYPE_OPTIONS,
  calculateDiscountedPrice,
  createScholarship,
  deleteScholarship,
  formatDateRange,
  formatRupiah,
  getScholarshipTypeKey,
  getScholarshipTypeLabel,
  getScholarships,
  toScholarshipCategoryKey,
  toScholarshipTypeKey,
  updateScholarship,
  type CreateScholarshipPayload,
  type Scholarship,
  type ScholarshipCategoryKey,
  type ScholarshipTypeKey,
} from "@/services/scholarshipService";
import ProgramTracksManager from "@/components/training-course/ProgramTracksManager";
import { useActiveTrainingBatch } from "@/hooks/useActiveTrainingBatch";
import {
  ConfirmDeleteModal,
  SuccessModal,
} from "@/components/training-course/FeedbackModals";

const BATCH_19 = "Batch 19";
const BATCH_19_REFERENCE_URL = "https://maritimmuda.id/beasiswa-cbec19";

const DEFAULT_BATCH_19_ELIGIBILITY = [
  "WNI berusia 18-40 tahun",
  "Membuat Kartu Tanda Anggota (e-KTA) Maritim Muda Nusantara secara gratis melalui website hub.maritimmuda.id (Diprioritaskan)",
  "Melakukan klik repost dan mention 3 orang teman pada kolom komentar postingan Beasiswa International Blue Economist Certification Training Course - Batch 19 di Instagram feed akun @maritimmuda.id",
  "Mengisi formulir pendaftaran online",
  "Mengikuti seluruh rangkaian proses seleksi beasiswa",
];

const DEFAULT_BATCH_19_BENEFITS = [
  "Pelatihan International Blue Economist Certification Training Course - Foundation Level bersertifikat senilai USD 199 (29 Desember 2026, online)",
  "Ujian Sertifikasi Internasional Certified Blue Economist (CBEc) - Foundation Level oleh The Blue Economist International Association secara hibrid senilai USD 200",
  "Keanggotaan The Blue Economist International Association senilai USD 70 - USD 100 pada 1 tahun pertama mulai 1 Februari 2027",
  "Studi Lapangan Ekonomi Biru di Jakarta selama 2 hari 1 malam (19 - 20 Januari 2027)",
];

const BATCH_19_PRESETS: Array<CreateScholarshipPayload> = [
  {
    name: "CBEc Batch 19 - Fully Funded",
    date: "2026-12-29",
    end_date: "2027-02-05",
    batch_label: BATCH_19,
    type: "fully",
    category: "individual",
    original_price: 1799900,
    discount: 100,
    quota: 15,
    benefits: DEFAULT_BATCH_19_BENEFITS,
    eligibility: DEFAULT_BATCH_19_ELIGIBILITY,
    reference_url: BATCH_19_REFERENCE_URL,
  },
  {
    name: "CBEc Batch 19 - Partial Funded A",
    date: "2026-12-29",
    end_date: "2027-02-05",
    batch_label: BATCH_19,
    type: "partial_a",
    category: "individual",
    original_price: 1299900,
    discount: 0,
    quota: 10,
    benefits: DEFAULT_BATCH_19_BENEFITS,
    eligibility: DEFAULT_BATCH_19_ELIGIBILITY,
    reference_url: BATCH_19_REFERENCE_URL,
  },
  {
    name: "CBEc Batch 19 - Partial Funded B",
    date: "2026-12-29",
    end_date: "2027-02-05",
    batch_label: BATCH_19,
    type: "partial_b",
    category: "individual",
    original_price: 1799900,
    discount: 0,
    quota: 5,
    benefits: DEFAULT_BATCH_19_BENEFITS,
    eligibility: DEFAULT_BATCH_19_ELIGIBILITY,
    reference_url: BATCH_19_REFERENCE_URL,
  },
];

type ScholarshipDraft = {
  name: string;
  batch_label: string;
  date: string;
  end_date: string;
  type: ScholarshipTypeKey;
  category: ScholarshipCategoryKey;
  original_price: string;
  discount: string;
  quota: string;
  reference_url: string;
  benefitsText: string;
  eligibilityText: string;
};

function createDefaultDraft(type: ScholarshipTypeKey): ScholarshipDraft {
  const preset = BATCH_19_PRESETS.find((item) => item.type === type) ?? BATCH_19_PRESETS[0];
  return {
    name: preset.name,
    batch_label: preset.batch_label ?? BATCH_19,
    date: preset.date,
    end_date: preset.end_date ?? "",
    type: preset.type,
    category: preset.category,
    original_price: String(preset.original_price),
    discount: String(preset.discount),
    quota: String(preset.quota ?? 0),
    reference_url: preset.reference_url ?? BATCH_19_REFERENCE_URL,
    benefitsText: (preset.benefits ?? []).join("\n"),
    eligibilityText: (preset.eligibility ?? []).join("\n"),
  };
}

function replaceBatchInName(name: string, batchLabel: string): string {
  return name.replace(/\bBatch\s+\d+\b/gi, batchLabel);
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function parseLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function toDraft(scholarship: Scholarship, batchLabel: string): ScholarshipDraft {
  return {
    name: replaceBatchInName(scholarship.name, batchLabel),
    batch_label: batchLabel,
    date: scholarship.date ? scholarship.date.slice(0, 10) : "2026-12-29",
    end_date: scholarship.end_date ? scholarship.end_date.slice(0, 10) : "",
    type: toScholarshipTypeKey(scholarship.type),
    category: toScholarshipCategoryKey(scholarship.category),
    original_price: String(Number(scholarship.original_price ?? 0)),
    discount: String(Number(scholarship.discount ?? 0)),
    quota: String(Number(scholarship.quota ?? 0)),
    reference_url: scholarship.reference_url ?? BATCH_19_REFERENCE_URL,
    benefitsText: (scholarship.benefits ?? []).join("\n"),
    eligibilityText: (scholarship.eligibility ?? []).join("\n"),
  };
}

function validateDraft(draft: ScholarshipDraft): string | null {
  if (!draft.name.trim()) return "Nama beasiswa wajib diisi.";
  const originalPrice = Number(draft.original_price);
  const discount = Number(draft.discount);
  const quota = Number(draft.quota);

  if (!Number.isFinite(originalPrice) || originalPrice < 0) {
    return "Harga asli harus berupa angka 0 atau lebih.";
  }
  if (!Number.isInteger(discount) || discount < 0 || discount > 100) {
    return "Diskon harus berupa bilangan bulat antara 0 sampai 100.";
  }
  if (!Number.isInteger(quota) || quota < 0) {
    return "Kuota harus berupa bilangan bulat 0 atau lebih.";
  }
  if (draft.end_date && draft.date && draft.end_date < draft.date) {
    return "Tanggal akhir program tidak boleh lebih awal dari tanggal mulai.";
  }
  return null;
}

/**
 * Selects the 3 official scholarship categories, preferring the active batch
 * while retaining older records as a fallback until that batch is configured.
 */
function pickOfficialThreeScholarships(
  items: Scholarship[],
  preferredBatchLabel: string,
): Scholarship[] {
  const byType = new Map<ScholarshipTypeKey, Scholarship>();

  const scoreBatch = (item: Scholarship) => {
    const batchLabel = (item.batch_label ?? "").trim().toLowerCase();
    if (batchLabel === preferredBatchLabel.toLowerCase()) return 10;
    if (batchLabel === BATCH_19.toLowerCase()) return 5;
    return 0;
  };

  const scoreItem = (item: Scholarship): number => {
    return (
      scoreBatch(item) * 100 +
      (item.status === "Active" ? 4 : 0) +
      ((item.quota ?? 0) > 0 ? 2 : 0)
    );
  };

  for (const item of items) {
    const key = getScholarshipTypeKey(item.type);
    if (!key) continue;

    const existing = byType.get(key);
    if (!existing) {
      byType.set(key, item);
      continue;
    }
    const existingScore = scoreItem(existing);
    const nextScore = scoreItem(item);
    if (nextScore > existingScore || (nextScore === existingScore && item.id > existing.id)) {
      byType.set(key, item);
    }
  }

  return SCHOLARSHIP_TYPE_OPTIONS.map((option) => byType.get(option.key)).filter(
    (item): item is Scholarship => Boolean(item),
  );
}

export default function ScholarshipsTypePage() {
  const { activeBatch } = useActiveTrainingBatch();
  const activeBatchLabel = activeBatch
    ? `Batch ${activeBatch.batch_number}`
    : BATCH_19;
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ScholarshipDraft | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionNotice, setActionNotice] = useState<{
    kind: "success" | "error";
    text: string;
  } | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [successPopup, setSuccessPopup] = useState<{
    title: string;
    description: string;
  } | null>(null);
  const [isSyncingPresets, setIsSyncingPresets] = useState(false);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDraft, setNewDraft] = useState<ScholarshipDraft>(() => createDefaultDraft("fully"));
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [activeTab, setActiveTab] = useState<"scholarships" | "programs">("scholarships");

  // Keep the 3 official categories and prefer records for the active training batch.
  const officialScholarships = useMemo(
    () => pickOfficialThreeScholarships(scholarships, activeBatchLabel),
    [activeBatchLabel, scholarships],
  );

  const missingPresets = useMemo(() => {
    const existingTypes = new Set<ScholarshipTypeKey>();
    for (const item of officialScholarships) {
      const key = getScholarshipTypeKey(item.type);
      if (key) existingTypes.add(key);
    }
    return BATCH_19_PRESETS.filter((preset) => !existingTypes.has(preset.type));
  }, [officialScholarships]);

  const fetchScholarships = useCallback(async (preferredId?: number | null) => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await getScholarships();
      const sorted = [...data].sort((a, b) => a.id - b.id);
      const visible = pickOfficialThreeScholarships(sorted, activeBatchLabel);
      setScholarships(sorted);
      setSelectedId((prev) => {
        const target = preferredId ?? prev;
        if (target && visible.some((item) => item.id === target)) return target;
        return visible[0]?.id ?? null;
      });
    } catch (error: unknown) {
      setLoadError(
        getApiErrorMessage(error, "Gagal memuat data tipe beasiswa dari server."),
      );
    } finally {
      setIsLoading(false);
    }
  }, [activeBatchLabel]);

  useEffect(() => {
    void fetchScholarships();
  }, [fetchScholarships]);

  const selected = useMemo(
    () =>
      officialScholarships.find((item) => item.id === selectedId) ??
      officialScholarships[0] ??
      null,
    [officialScholarships, selectedId],
  );

  useEffect(() => {
    setEditDraft(selected ? toDraft(selected, activeBatchLabel) : null);
    setConfirmDelete(false);
  }, [activeBatchLabel, selected]);

  const editPreviewPrice = useMemo(() => {
    if (!editDraft) return 0;
    return calculateDiscountedPrice(
      Number(editDraft.original_price),
      Number(editDraft.discount),
    );
  }, [editDraft]);

  const newPreviewPrice = useMemo(
    () =>
      calculateDiscountedPrice(
        Number(newDraft.original_price),
        Number(newDraft.discount),
      ),
    [newDraft.original_price, newDraft.discount],
  );

  const selectItem = (item: Scholarship) => {
    setSelectedId(item.id);
    setActionNotice(null);
    setConfirmDelete(false);
  };

  const openAddModal = () => {
    const nextMissing = missingPresets[0]?.type ?? "fully";
    setFormError("");
    const draft = createDefaultDraft(nextMissing);
    setNewDraft({
      ...draft,
      batch_label: activeBatchLabel,
      name: replaceBatchInName(draft.name, activeBatchLabel),
    });
    setIsAddModalOpen(true);
  };

  const handleSaveChanges = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !editDraft) return;

    const validationError = validateDraft(editDraft);
    if (validationError) {
      setActionNotice({ kind: "error", text: validationError });
      return;
    }

    setIsSaving(true);
    setActionNotice(null);
    try {
      const updated = await updateScholarship(selected.id, {
        name: editDraft.name.trim(),
        batch_label: editDraft.batch_label.trim() || activeBatchLabel,
        date: editDraft.date,
        end_date: editDraft.end_date || null,
        type: editDraft.type,
        category: editDraft.category,
        original_price: Number(editDraft.original_price),
        discount: Number(editDraft.discount),
        quota: Number(editDraft.quota),
        reference_url: editDraft.reference_url.trim() || null,
        benefits: parseLines(editDraft.benefitsText),
        eligibility: parseLines(editDraft.eligibilityText),
      });
      setScholarships((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setActionNotice(null);
      setSuccessPopup({
        title: "Perubahan berhasil disimpan",
        description: `Data beasiswa "${updated.name}" berhasil diperbarui di database dan langsung tersinkron ke halaman user.`,
      });
    } catch (error: unknown) {
      setActionNotice({
        kind: "error",
        text: getApiErrorMessage(error, "Gagal menyimpan perubahan beasiswa."),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!selected) return;
    const nextStatus = selected.status === "Active" ? "DEACTIVE" : "ACTIVE";
    setIsTogglingStatus(true);
    setActionNotice(null);
    try {
      const updated = await updateScholarship(selected.id, { status: nextStatus });
      setScholarships((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setActionNotice(null);
      setSuccessPopup({
        title:
          updated.status === "Active"
            ? "Beasiswa diaktifkan"
            : "Beasiswa dinonaktifkan",
        description: `Status "${updated.name}" berhasil diubah menjadi ${updated.status === "Active" ? "Aktif" : "Nonaktif"}.`,
      });
    } catch (error: unknown) {
      setActionNotice({
        kind: "error",
        text: getApiErrorMessage(error, "Gagal mengubah status beasiswa."),
      });
    } finally {
      setIsTogglingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setIsDeleting(true);
    setActionNotice(null);
    try {
      await deleteScholarship(selected.id);
      const remaining = scholarships.filter((item) => item.id !== selected.id);
      const nextVisible = pickOfficialThreeScholarships(remaining, activeBatchLabel);
      setScholarships(remaining);
      setSelectedId(nextVisible[0]?.id ?? null);
      const deletedName = selected.name;
      setConfirmDelete(false);
      setActionNotice(null);
      setSuccessPopup({
        title: "Beasiswa berhasil dihapus",
        description: `Data "${deletedName}" telah dihapus permanen dari database.`,
      });
    } catch (error: unknown) {
      setActionNotice({
        kind: "error",
        text: getApiErrorMessage(error, "Gagal menghapus data beasiswa."),
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateDraft(newDraft);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setIsCreating(true);
    setFormError("");
    try {
      const created = await createScholarship({
        name: newDraft.name.trim(),
        batch_label: newDraft.batch_label.trim() || activeBatchLabel,
        date: newDraft.date,
        end_date: newDraft.end_date || null,
        type: newDraft.type,
        category: newDraft.category,
        original_price: Number(newDraft.original_price),
        discount: Number(newDraft.discount),
        quota: Number(newDraft.quota),
        reference_url: newDraft.reference_url.trim() || null,
        benefits: parseLines(newDraft.benefitsText),
        eligibility: parseLines(newDraft.eligibilityText),
      });
      setScholarships((current) => [...current, created]);
      setSelectedId(created.id);
      setIsAddModalOpen(false);
      setActionNotice(null);
      setSuccessPopup({
        title: "Tipe beasiswa berhasil ditambahkan",
        description: `Beasiswa "${created.name}" berhasil disimpan ke database dan langsung tampil di halaman user.`,
      });
    } catch (error: unknown) {
      setFormError(getApiErrorMessage(error, "Gagal menambahkan tipe beasiswa."));
    } finally {
      setIsCreating(false);
    }
  };

  const handleSyncPresets = async () => {
    if (missingPresets.length === 0) return;
    setIsSyncingPresets(true);
    setActionNotice(null);
    try {
      const createdList: Scholarship[] = [];
      for (const preset of missingPresets) {
        const created = await createScholarship({
          ...preset,
          name: replaceBatchInName(preset.name, activeBatchLabel),
          batch_label: activeBatchLabel,
        });
        createdList.push(created);
      }
      setScholarships((current) => [...current, ...createdList]);
      if (createdList[0]) setSelectedId(createdList[0].id);
      setActionNotice(null);
      setSuccessPopup({
        title: "Preset berhasil ditambahkan",
        description: `${createdList.length} skema resmi CBEc ${activeBatchLabel} berhasil disimpan ke database.`,
      });
    } catch (error: unknown) {
      setActionNotice({
        kind: "error",
        text: getApiErrorMessage(
          error,
          "Gagal menyinkronkan preset CBEc Batch 19 ke database.",
        ),
      });
    } finally {
      setIsSyncingPresets(false);
    }
  };

  return (
    <div className="min-h-screen w-full max-w-full bg-[#f5f8fe] text-slate-900">
      <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs text-slate-500 sm:text-sm">
            Training Course /{" "}
            <span className="font-medium text-slate-700">Scholarships Type</span>
          </p>
          <h1 className="mt-1 text-xl font-bold tracking-tight text-slate-950 sm:text-2xl lg:text-3xl">
            Tipe &amp; Skema Beasiswa
          </h1>
          <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-600 sm:text-sm">
            Menampilkan 3 kategori resmi beasiswa (Fully Funded, Partial Funded A, dan Partial Funded B) sesuai{" "}
            <a
              href={BATCH_19_REFERENCE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-sky-700 hover:text-sky-800 hover:underline"
            >
              Referensi resmi Batch 19
              <ExternalLink size={13} />
            </a>
            . Pengaturan batch lain dikelola terpisah agar tidak tercampur.
          </p>
        </div>

        {activeTab === "scholarships" && missingPresets.length > 0 && (
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {!isLoading && !loadError && (
              <button
                type="button"
                onClick={handleSyncPresets}
                disabled={isSyncingPresets}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-sky-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-sky-800 transition hover:bg-sky-50 disabled:opacity-60 sm:w-auto"
              >
                {isSyncingPresets ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <RefreshCw size={15} />
                )}
                Muat Preset ({missingPresets.length})
              </button>
            )}
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 sm:w-auto"
            >
              <Plus size={16} />
              Tambah Tipe
            </button>
          </div>
        )}
      </header>

      <nav
        aria-label="Tab manajemen beasiswa"
        className="mb-5 flex flex-wrap gap-2 border-b border-slate-200 pb-3"
      >
        <button
          type="button"
          onClick={() => setActiveTab("scholarships")}
          className={`flex-1 rounded-lg px-3.5 py-2 text-center text-xs font-semibold transition sm:flex-none sm:px-4 sm:text-sm ${
            activeTab === "scholarships"
              ? "bg-sky-700 text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Skema Beasiswa ({officialScholarships.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("programs")}
          className={`flex-1 rounded-lg px-3.5 py-2 text-center text-xs font-semibold transition sm:flex-none sm:px-4 sm:text-sm ${
            activeTab === "programs"
              ? "bg-sky-700 text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Jalur Program &amp; Isi Card
        </button>
      </nav>

      {activeTab === "programs" ? (
        <ProgramTracksManager />
      ) : (
        <>
          {actionNotice && (
            <div
              role={actionNotice.kind === "error" ? "alert" : "status"}
              className={`mb-4 rounded-lg border px-4 py-2.5 text-sm ${
                actionNotice.kind === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {actionNotice.text}
            </div>
          )}

          {loadError && (
            <div
              role="alert"
              className="mb-4 flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="min-w-0 break-words">{loadError}</span>
              <button
                type="button"
                onClick={() => void fetchScholarships()}
                className="inline-flex w-fit items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <RefreshCw size={13} />
                Coba Lagi
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-10 text-sm text-slate-500 sm:p-12">
              <Loader2 size={18} className="mr-2 animate-spin text-sky-700" />
              Memuat skema beasiswa dari database...
            </div>
          ) : officialScholarships.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center sm:p-10">
              <h2 className="text-base font-semibold text-slate-900">
                Belum ada skema beasiswa resmi
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
                Muat tiga kategori resmi dari referensi Batch 19 (Fully Funded, Partial Funded A, dan Partial Funded B) atau tambahkan secara manual.
              </p>
              <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleSyncPresets}
                  disabled={isSyncingPresets}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
                >
                  {isSyncingPresets ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <RefreshCw size={15} />
                  )}
                  Muat Preset CBEc Batch 19
                </button>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Plus size={15} />
                  Tambah Manual
                </button>
              </div>
            </div>
          ) : (
            <main className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.4fr)]">
              <section aria-label="Daftar 3 kategori beasiswa resmi" className="min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center rounded-full bg-sky-700 px-3 py-1 text-xs font-medium text-white">
                    Semua ({officialScholarships.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => void fetchScholarships(selected?.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"
                  >
                    <RefreshCw size={11} />
                    Muat Ulang
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                  {officialScholarships.map((item) => {
                    const isSelected = item.id === selected?.id;
                    const isActive = item.status === "Active";
                    const typeLabel = getScholarshipTypeLabel(item.type);

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectItem(item)}
                        aria-pressed={isSelected}
                        className={`flex w-full min-w-0 flex-col justify-between rounded-xl border bg-white p-3.5 text-left transition ${
                          isSelected
                            ? "border-sky-700 ring-1 ring-sky-700"
                            : "border-slate-200 hover:border-sky-300"
                        }`}
                      >
                        <span className="flex w-full items-start justify-between gap-2">
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-900">
                              {replaceBatchInName(item.name, activeBatchLabel)}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-4 text-slate-500">
                              {typeLabel} · {formatDateRange(item.date, item.end_date)}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium sm:px-2.5 sm:text-[11px] ${
                              isActive
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {isActive ? "Aktif" : "Nonaktif"}
                          </span>
                        </span>
                        <span className="mt-2.5 flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs">
                          <span className="font-semibold text-sky-800">
                            {formatRupiah(Number(item.price))}
                          </span>
                          <span className="shrink-0 text-slate-500">
                            {item.discount > 0 ? `Diskon ${item.discount}% · ` : ""}
                            Kuota {item.quota ?? 0}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {selected && editDraft && (
                <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="flex flex-col gap-3 border-b border-slate-100 pb-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="break-words text-base font-semibold text-slate-950 sm:text-lg">
                          {replaceBatchInName(selected.name, activeBatchLabel)}
                        </h2>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            selected.status === "Active"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {selected.status === "Active" ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                      <p className="mt-1 break-words text-xs text-slate-500">
                        Kode:{" "}
                        <span className="font-mono text-slate-700">
                          {selected.code || "—"}
                        </span>
                        {selected.reference_url && (
                          <>
                            {" "}
                            ·{" "}
                            <a
                              href={selected.reference_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline"
                            >
                              Link Resmi
                              <ExternalLink size={11} />
                            </a>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleStatus}
                        disabled={isTogglingStatus}
                        className="flex-1 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60 sm:flex-none sm:py-1.5"
                      >
                        {isTogglingStatus
                          ? "Menyimpan..."
                          : selected.status === "Active"
                            ? "Nonaktifkan"
                            : "Aktifkan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 transition hover:bg-rose-100 sm:flex-none sm:py-1.5"
                      >
                        <Trash2 size={13} />
                        Hapus
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500 sm:text-xs">Harga Akhir (DB)</p>
                      <p className="mt-1 text-base font-bold text-sky-800">
                        {formatRupiah(Number(selected.price))}
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500 sm:text-xs">Harga Asli / Diskon</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {formatRupiah(Number(selected.original_price))} · {selected.discount}%
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                      <p className="text-[11px] text-slate-500 sm:text-xs">Kuota Penerima (DB)</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {selected.quota ?? 0} kursi ({getScholarshipTypeLabel(selected.type)})
                      </p>
                    </div>
                  </div>

                  <form
                    onSubmit={handleSaveChanges}
                    className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4"
                  >
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <h3 className="text-sm font-semibold text-slate-900">
                        Edit Data Beasiswa (Tersimpan ke Database)
                      </h3>
                      <span className="text-xs text-slate-600">
                        Pratinjau harga akhir:{" "}
                        <strong className="text-sky-800">
                          {formatRupiah(editPreviewPrice)}
                        </strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block text-xs font-medium text-slate-700">
                        Nama Beasiswa
                        <input
                          required
                          value={editDraft.name}
                          onChange={(event) =>
                            setEditDraft({ ...editDraft, name: event.target.value })
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>

                      <label className="block text-xs font-medium text-slate-700">
                        Batch / Periode
                        <input
                          value={editDraft.batch_label}
                          onChange={(event) =>
                            setEditDraft({ ...editDraft, batch_label: event.target.value })
                          }
                          placeholder="Contoh: Batch 19"
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>

                      <label className="block text-xs font-medium text-slate-700">
                        Harga Asli (Rp)
                        <input
                          required
                          type="number"
                          min="0"
                          step="1"
                          value={editDraft.original_price}
                          onChange={(event) =>
                            setEditDraft({
                              ...editDraft,
                              original_price: event.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>

                      <label className="block text-xs font-medium text-slate-700">
                        Diskon (%)
                        <input
                          required
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={editDraft.discount}
                          onChange={(event) =>
                            setEditDraft({
                              ...editDraft,
                              discount: event.target.value,
                            })
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>

                      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                        Kuota Penerima (kursi)
                        <input
                          required
                          type="number"
                          min="0"
                          step="1"
                          value={editDraft.quota}
                          onChange={(event) =>
                            setEditDraft({ ...editDraft, quota: event.target.value })
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100 sm:w-44"
                        />
                      </label>

                      <label className="block text-xs font-medium text-slate-700">
                        Tanggal Mulai Program
                        <input
                          required
                          type="date"
                          value={editDraft.date}
                          onChange={(event) =>
                            setEditDraft({ ...editDraft, date: event.target.value })
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>

                      <label className="block text-xs font-medium text-slate-700">
                        Tanggal Akhir Program
                        <input
                          type="date"
                          min={editDraft.date || undefined}
                          value={editDraft.end_date}
                          onChange={(event) =>
                            setEditDraft({ ...editDraft, end_date: event.target.value })
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>

                      <label className="block text-xs font-medium text-slate-700">
                        Kategori Beasiswa
                        <select
                          value={editDraft.type}
                          onChange={(event) =>
                            setEditDraft({
                              ...editDraft,
                              type: event.target.value as ScholarshipTypeKey,
                            })
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        >
                          {SCHOLARSHIP_TYPE_OPTIONS.map((option) => (
                            <option key={option.key} value={option.key}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-xs font-medium text-slate-700">
                        Kategori Peserta
                        <select
                          value={editDraft.category}
                          onChange={(event) =>
                            setEditDraft({
                              ...editDraft,
                              category: event.target.value as ScholarshipCategoryKey,
                            })
                          }
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        >
                          {SCHOLARSHIP_CATEGORY_OPTIONS.map((option) => (
                            <option key={option.key} value={option.key}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                        Link Referensi Resmi (opsional)
                        <input
                          type="url"
                          value={editDraft.reference_url}
                          onChange={(event) =>
                            setEditDraft({
                              ...editDraft,
                              reference_url: event.target.value,
                            })
                          }
                          placeholder={BATCH_19_REFERENCE_URL}
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>

                      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                        Fasilitas &amp; Paket Beasiswa (satu item per baris)
                        <textarea
                          rows={4}
                          value={editDraft.benefitsText}
                          onChange={(event) =>
                            setEditDraft({
                              ...editDraft,
                              benefitsText: event.target.value,
                            })
                          }
                          placeholder="Tulis satu fasilitas per baris..."
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>

                      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
                        Syarat &amp; Kelayakan (satu item per baris)
                        <textarea
                          rows={4}
                          value={editDraft.eligibilityText}
                          onChange={(event) =>
                            setEditDraft({
                              ...editDraft,
                              eligibilityText: event.target.value,
                            })
                          }
                          placeholder="Tulis satu syarat per baris..."
                          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                        />
                      </label>
                    </div>

                    <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-sky-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60 sm:w-auto sm:py-2"
                      >
                        {isSaving ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Save size={14} />
                        )}
                        {isSaving ? "Menyimpan..." : "Simpan Semua Perubahan"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditDraft(toDraft(selected, activeBatchLabel));
                          setActionNotice(null);
                        }}
                        className="w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 sm:w-auto sm:py-2"
                      >
                        Reset Form
                      </button>
                    </div>
                  </form>

                  {(selected.benefits?.length ?? 0) > 0 && (
                    <div className="mt-4">
                      <h3 className="text-sm font-medium text-slate-800">
                        Pratinjau Fasilitas &amp; Paket Beasiswa (dari DB)
                      </h3>
                      <ul className="mt-2 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        {selected.benefits.map((benefit) => (
                          <li
                            key={benefit}
                            className="flex items-start gap-2 text-xs leading-5 text-slate-600"
                          >
                            <CheckCircle2
                              size={13}
                              className="mt-0.5 shrink-0 text-emerald-600"
                            />
                            <span className="min-w-0 break-words">{benefit}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {(selected.eligibility?.length ?? 0) > 0 && (
                    <div className="mt-4">
                      <h3 className="text-sm font-medium text-slate-800">
                        Pratinjau Syarat &amp; Kelayakan (dari DB)
                      </h3>
                      <ul className="mt-2 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
                        {selected.eligibility.map((requirement) => (
                          <li
                            key={requirement}
                            className="flex items-start gap-2 text-xs leading-5 text-slate-600"
                          >
                            <CheckCircle2
                              size={13}
                              className="mt-0.5 shrink-0 text-sky-700"
                            />
                            <span className="min-w-0 break-words">{requirement}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}
            </main>
          )}

          {isAddModalOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-3 sm:p-4"
              role="presentation"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget && !isCreating) {
                  setIsAddModalOpen(false);
                }
              }}
            >
              <form
                onSubmit={handleCreate}
                role="dialog"
                aria-modal="true"
                aria-labelledby="add-scholarship-type-title"
                className="my-auto flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-5 sm:py-4">
                  <div className="min-w-0">
                    <h2
                      id="add-scholarship-type-title"
                      className="text-base font-semibold text-slate-950 sm:text-lg"
                    >
                      Tambah Tipe Beasiswa
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Pilih salah satu dari 3 kategori resmi Batch 19
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    disabled={isCreating}
                    aria-label="Tutup"
                    className="shrink-0 rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                    <label className="block text-sm font-medium text-slate-700">
                      Nama Beasiswa
                      <input
                        required
                        value={newDraft.name}
                        onChange={(event) =>
                          setNewDraft({ ...newDraft, name: event.target.value })
                        }
                        placeholder="Contoh: CBEc Batch 19 - Partial Funded A"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>

                    <label className="block text-sm font-medium text-slate-700">
                      Batch / Periode
                      <input
                        value={newDraft.batch_label}
                        onChange={(event) =>
                          setNewDraft({ ...newDraft, batch_label: event.target.value })
                        }
                        placeholder="Batch 19"
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                    <label className="block text-sm font-medium text-slate-700">
                      Kategori Beasiswa
                      <select
                        value={newDraft.type}
                        onChange={(event) => {
                          const nextType = event.target.value as ScholarshipTypeKey;
                          const draft = createDefaultDraft(nextType);
                          setNewDraft({
                            ...draft,
                            batch_label: activeBatchLabel,
                            name: replaceBatchInName(draft.name, activeBatchLabel),
                          });
                        }}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      >
                        {SCHOLARSHIP_TYPE_OPTIONS.map((option) => (
                          <option key={option.key} value={option.key}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-sm font-medium text-slate-700">
                      Kategori Peserta
                      <select
                        value={newDraft.category}
                        onChange={(event) =>
                          setNewDraft({
                            ...newDraft,
                            category: event.target.value as ScholarshipCategoryKey,
                          })
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      >
                        {SCHOLARSHIP_CATEGORY_OPTIONS.map((option) => (
                          <option key={option.key} value={option.key}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4">
                    <label className="block text-sm font-medium text-slate-700">
                      Harga Asli (Rp)
                      <input
                        required
                        type="number"
                        min="0"
                        step="1"
                        value={newDraft.original_price}
                        onChange={(event) =>
                          setNewDraft({
                            ...newDraft,
                            original_price: event.target.value,
                          })
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>

                    <label className="block text-sm font-medium text-slate-700">
                      Diskon (%)
                      <input
                        required
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        value={newDraft.discount}
                        onChange={(event) =>
                          setNewDraft({ ...newDraft, discount: event.target.value })
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>

                    <label className="block text-sm font-medium text-slate-700">
                      Kuota
                      <input
                        required
                        type="number"
                        min="0"
                        step="1"
                        value={newDraft.quota}
                        onChange={(event) =>
                          setNewDraft({ ...newDraft, quota: event.target.value })
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>
                  </div>

                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    Harga akhir otomatis dihitung backend:{" "}
                    <strong className="text-sky-800">
                      {formatRupiah(newPreviewPrice)}
                    </strong>
                  </p>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
                    <label className="block text-sm font-medium text-slate-700">
                      Tanggal Mulai Program
                      <input
                        required
                        type="date"
                        value={newDraft.date}
                        onChange={(event) =>
                          setNewDraft({ ...newDraft, date: event.target.value })
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>

                    <label className="block text-sm font-medium text-slate-700">
                      Tanggal Akhir Program
                      <input
                        type="date"
                        min={newDraft.date || undefined}
                        value={newDraft.end_date}
                        onChange={(event) =>
                          setNewDraft({ ...newDraft, end_date: event.target.value })
                        }
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                    </label>
                  </div>

                  <label className="block text-sm font-medium text-slate-700">
                    Link Referensi Resmi (opsional)
                    <input
                      type="url"
                      value={newDraft.reference_url}
                      onChange={(event) =>
                        setNewDraft({
                          ...newDraft,
                          reference_url: event.target.value,
                        })
                      }
                      placeholder={BATCH_19_REFERENCE_URL}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                    />
                  </label>

                  <label className="block text-sm font-medium text-slate-700">
                    Fasilitas &amp; Paket Beasiswa (satu per baris)
                    <textarea
                      rows={3}
                      value={newDraft.benefitsText}
                      onChange={(event) =>
                        setNewDraft({
                          ...newDraft,
                          benefitsText: event.target.value,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                    />
                  </label>

                  <label className="block text-sm font-medium text-slate-700">
                    Syarat &amp; Kelayakan (satu per baris)
                    <textarea
                      rows={3}
                      value={newDraft.eligibilityText}
                      onChange={(event) =>
                        setNewDraft({
                          ...newDraft,
                          eligibilityText: event.target.value,
                        })
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                    />
                  </label>

                  {formError && (
                    <p role="alert" className="text-sm text-red-600">
                      {formError}
                    </p>
                  )}
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-4 py-3.5 sm:flex-row sm:justify-end sm:px-5 sm:py-4">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    disabled={isCreating}
                    className="w-full rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60 sm:w-auto"
                  >
                    {isCreating && <Loader2 size={14} className="animate-spin" />}
                    {isCreating ? "Menyimpan..." : "Tambah Tipe"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {confirmDelete && selected && (
            <ConfirmDeleteModal
              title="Hapus skema beasiswa?"
              itemName={selected.name}
              description="Data akan dihapus dari database dan tidak lagi tampil di halaman user."
              isDeleting={isDeleting}
              onCancel={() => setConfirmDelete(false)}
              onConfirm={() => void handleDelete()}
            />
          )}

          {successPopup && (
            <SuccessModal
              title={successPopup.title}
              description={successPopup.description}
              onClose={() => setSuccessPopup(null)}
            />
          )}
        </>
      )}
    </div>
  );
}
