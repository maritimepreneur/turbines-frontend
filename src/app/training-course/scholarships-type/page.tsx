"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { ExternalLink, Loader2, Plus, Save, Trash2 } from "lucide-react";
import {
  SCHOLARSHIP_CATEGORY_OPTIONS,
  SCHOLARSHIP_TYPE_OPTIONS,
  calculateDiscountedPrice,
  createScholarship,
  deleteScholarship,
  formatDateRange,
  formatRupiah,
  getScholarships,
  getScholarshipTypeKey,
  toScholarshipCategoryKey,
  toScholarshipTypeKey,
  updateScholarship,
  type CreateScholarshipPayload,
  type Scholarship,
  type ScholarshipCategoryKey,
  type ScholarshipTypeKey,
} from "@/services/scholarshipService";

const BATCH_19 = "Batch 19";
const BATCH_19_REFERENCE_URL = "https://maritimmuda.id/beasiswa-cbec19";

const DEFAULT_BENEFITS = [
  "Pelatihan International Blue Economist Certification Training Course - Foundation Level bersertifikat senilai USD 199.",
  "Ujian sertifikasi internasional Certified Blue Economist (CBEc) - Foundation Level senilai USD 200.",
  "Keanggotaan The Blue Economist International Association untuk tahun pertama.",
  "Studi lapangan ekonomi biru di Jakarta selama 2 hari 1 malam.",
];

const DEFAULT_ELIGIBILITY = [
  "WNI berusia 18-40 tahun.",
  "Membuat Kartu Tanda Anggota (e-KTA) Maritim Muda Nusantara (diprioritaskan).",
  "Repost dan mention 3 teman pada unggahan beasiswa Batch 19 di Instagram @maritimmuda.id.",
  "Mengisi formulir pendaftaran.",
  "Mengikuti seluruh rangkaian seleksi beasiswa.",
];

type ScholarshipDraft = {
  name: string;
  type: ScholarshipTypeKey;
  category: ScholarshipCategoryKey;
  originalPrice: string;
  discount: string;
  quota: string;
  startDate: string;
  endDate: string;
  referenceUrl: string;
  benefitsText: string;
  eligibilityText: string;
};

function isBatch19Scholarship(item: Scholarship): boolean {
  return (
    (item.batch_label ?? "").trim().toLowerCase() === BATCH_19.toLowerCase() &&
    getScholarshipTypeKey(item.type) !== null
  );
}

function getTypeRank(value: string): number {
  const key = getScholarshipTypeKey(value);
  return key ? SCHOLARSHIP_TYPE_OPTIONS.findIndex((option) => option.key === key) : 99;
}

function getTypeLabel(value: string): string {
  const key = getScholarshipTypeKey(value);
  return SCHOLARSHIP_TYPE_OPTIONS.find((option) => option.key === key)?.label ?? value;
}

function createDefaultDraft(type: ScholarshipTypeKey): ScholarshipDraft {
  const option = SCHOLARSHIP_TYPE_OPTIONS.find((item) => item.key === type);
  const defaults = {
    fully: { price: "1799900", discount: "100", quota: "15" },
    partial_a: { price: "1299900", discount: "0", quota: "10" },
    partial_b: { price: "1799900", discount: "0", quota: "5" },
  }[type];

  return {
    name: `CBEc Batch 19 - ${option?.label ?? "Beasiswa"}`,
    type,
    category: "individual",
    originalPrice: defaults.price,
    discount: defaults.discount,
    quota: defaults.quota,
    startDate: "2026-12-29",
    endDate: "2027-02-05",
    referenceUrl: BATCH_19_REFERENCE_URL,
    benefitsText: DEFAULT_BENEFITS.join("\n"),
    eligibilityText: DEFAULT_ELIGIBILITY.join("\n"),
  };
}

function toDraft(item: Scholarship): ScholarshipDraft {
  return {
    name: item.name,
    type: toScholarshipTypeKey(item.type),
    category: toScholarshipCategoryKey(item.category),
    originalPrice: String(Number(item.original_price ?? 0)),
    discount: String(Number(item.discount ?? 0)),
    quota: String(Number(item.quota ?? 0)),
    startDate: item.date ? item.date.slice(0, 10) : "2026-12-29",
    endDate: item.end_date ? item.end_date.slice(0, 10) : "",
    referenceUrl: item.reference_url ?? BATCH_19_REFERENCE_URL,
    benefitsText: (item.benefits ?? []).join("\n"),
    eligibilityText: (item.eligibility ?? []).join("\n"),
  };
}

function parseLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function validateDraft(draft: ScholarshipDraft): string | null {
  if (!draft.name.trim()) return "Nama beasiswa wajib diisi.";

  const price = Number(draft.originalPrice);
  const discount = Number(draft.discount);
  const quota = Number(draft.quota);

  if (!Number.isFinite(price) || price < 0) {
    return "Harga asli harus berupa angka 0 atau lebih.";
  }
  if (!Number.isInteger(discount) || discount < 0 || discount > 100) {
    return "Diskon harus berupa bilangan bulat antara 0 sampai 100.";
  }
  if (!Number.isInteger(quota) || quota < 1) {
    return "Jumlah penerima harus berupa bilangan bulat minimal 1.";
  }
  if (draft.endDate && draft.startDate && draft.endDate < draft.startDate) {
    return "Tanggal akhir program tidak boleh lebih awal dari tanggal mulai.";
  }

  return null;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

function toPayload(draft: ScholarshipDraft): CreateScholarshipPayload {
  return {
    name: draft.name.trim(),
    type: draft.type,
    category: draft.category,
    batch_label: BATCH_19,
    date: draft.startDate,
    end_date: draft.endDate || null,
    original_price: Number(draft.originalPrice),
    discount: Number(draft.discount),
    quota: Number(draft.quota),
    benefits: parseLines(draft.benefitsText),
    eligibility: parseLines(draft.eligibilityText),
    reference_url: draft.referenceUrl.trim() || BATCH_19_REFERENCE_URL,
  };
}

export default function ScholarshipsTypePage() {
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ScholarshipDraft | null>(null);
  const [newDraft, setNewDraft] = useState<ScholarshipDraft | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const batch19Scholarships = useMemo(
    () =>
      scholarships
        .filter(isBatch19Scholarship)
        .sort((a, b) => getTypeRank(a.type) - getTypeRank(b.type) || a.id - b.id),
    [scholarships],
  );

  const selected = useMemo(
    () => batch19Scholarships.find((item) => item.id === selectedId) ?? null,
    [batch19Scholarships, selectedId],
  );

  const fetchScholarships = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await getScholarships();
      const inBatch = data
        .filter(isBatch19Scholarship)
        .sort((a, b) => getTypeRank(a.type) - getTypeRank(b.type) || a.id - b.id);
      setScholarships(data);
      setSelectedId((current) =>
        inBatch.some((item) => item.id === current) ? current : inBatch[0]?.id ?? null,
      );
    } catch (error: unknown) {
      console.error("Error loading scholarships:", error);
      setLoadError(getErrorMessage(error, "Gagal memuat data beasiswa dari server."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchScholarships();
  }, [fetchScholarships]);

  useEffect(() => {
    setEditDraft(selected ? toDraft(selected) : null);
    setConfirmDelete(false);
  }, [selected]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !editDraft) return;

    const validationError = validateDraft(editDraft);
    if (validationError) {
      setNotice({ kind: "error", text: validationError });
      return;
    }
    setIsSaving(true);
    setNotice(null);
    try {
      const updated = await updateScholarship(selected.id, toPayload(editDraft));
      setScholarships((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setNotice({ kind: "success", text: `Beasiswa "${updated.name}" berhasil disimpan.` });
    } catch (error: unknown) {
      setNotice({
        kind: "error",
        text: getErrorMessage(error, "Gagal menyimpan perubahan beasiswa."),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newDraft) return;

    const validationError = validateDraft(newDraft);
    if (validationError) {
      setFormError(validationError);
      return;
    }
    setIsSaving(true);
    setFormError("");
    try {
      const created = await createScholarship(toPayload(newDraft));
      setScholarships((current) => [...current, created]);
      setSelectedId(created.id);
      setNewDraft(null);
      setNotice({ kind: "success", text: `"${created.name}" berhasil dibuat.` });
    } catch (error: unknown) {
      setFormError(getErrorMessage(error, "Gagal membuat tipe beasiswa."));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!selected) return;
    setIsChangingStatus(true);
    setNotice(null);
    try {
      const updated = await updateScholarship(selected.id, {
        status: selected.status === "Active" ? "DEACTIVE" : "ACTIVE",
      });
      setScholarships((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setNotice({
        kind: "success",
        text: `"${updated.name}" sekarang ${updated.status === "Active" ? "aktif" : "nonaktif"}.`,
      });
    } catch (error: unknown) {
      setNotice({
        kind: "error",
        text: getErrorMessage(error, "Gagal mengubah status beasiswa."),
      });
    } finally {
      setIsChangingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setIsDeleting(true);
    setNotice(null);
    try {
      await deleteScholarship(selected.id);
      const remaining = batch19Scholarships.filter((item) => item.id !== selected.id);
      setScholarships((current) => current.filter((item) => item.id !== selected.id));
      setSelectedId(remaining[0]?.id ?? null);
      setConfirmDelete(false);
      setNotice({ kind: "success", text: `"${selected.name}" berhasil dihapus.` });
    } catch (error: unknown) {
      setNotice({
        kind: "error",
        text: getErrorMessage(error, "Gagal menghapus beasiswa."),
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f8fe] text-slate-900">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 sm:text-sm">
            Training Course / <span className="font-medium text-slate-700">Scholarships Type</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Tipe &amp; Skema Beasiswa
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kelola tiga kategori resmi Batch 19. Data batch lain tetap terpisah.
            {" "}
            <a
              href={BATCH_19_REFERENCE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline"
            >
              Referensi resmi
              <ExternalLink size={12} />
            </a>
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setNewDraft(createDefaultDraft(SCHOLARSHIP_TYPE_OPTIONS[0].key));
            setFormError("");
          }}
          disabled={isLoading}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={16} />
          Tambah Tipe
        </button>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white">
          Skema Beasiswa ({batch19Scholarships.length})
        </span>
        <button
          type="button"
          onClick={() => void fetchScholarships()}
          disabled={isLoading}
          aria-label="Tampilkan ulang semua skema beasiswa Batch 19"
          className="rounded-full border border-sky-200 bg-white px-3 py-1 text-xs font-medium text-sky-800 transition hover:border-sky-400 hover:bg-sky-50 disabled:cursor-wait disabled:opacity-60"
        >
          Semua ({batch19Scholarships.length})
        </button>
      </div>

      {notice && (
        <p
          role={notice.kind === "error" ? "alert" : "status"}
          className={`mb-4 rounded-lg border px-4 py-2.5 text-sm ${
            notice.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {notice.text}
        </p>
      )}

      {loadError && (
        <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void fetchScholarships()}
            className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
          <Loader2 size={18} className="mr-2 animate-spin text-sky-700" />
          Memuat skema beasiswa Batch 19...
        </div>
      ) : batch19Scholarships.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">Belum ada skema Batch 19</h2>
          <p className="mt-1 text-sm text-slate-600">
            Buat entri dengan salah satu dari tiga kategori resmi Batch 19.
          </p>
          <button
            type="button"
            onClick={() => {
              setNewDraft(createDefaultDraft(SCHOLARSHIP_TYPE_OPTIONS[0].key));
              setFormError("");
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus size={15} />
            Buat Beasiswa
          </button>
        </div>
      ) : (
        <main className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.3fr)]">
          <section aria-label="Daftar skema beasiswa Batch 19" className="space-y-2.5">
            {batch19Scholarships.map((item) => {
              const isSelected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setNotice(null);
                    setConfirmDelete(false);
                  }}
                  aria-pressed={isSelected}
                  className={`w-full rounded-xl border bg-white p-3.5 text-left transition ${
                    isSelected ? "border-sky-700 ring-1 ring-sky-700" : "border-slate-200 hover:border-sky-300"
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-900">{item.name}</span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">
                        {BATCH_19} · {getTypeLabel(item.type)} · {formatDateRange(item.date, item.end_date)}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      item.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
                    }`}>
                      {item.status === "Active" ? "Aktif" : "Nonaktif"}
                    </span>
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-sky-800">{formatRupiah(Number(item.price))}</span>
                    <span className="shrink-0 text-slate-500">
                      {item.discount > 0 ? `Diskon ${item.discount}% · ` : ""}
                      Kuota {item.quota}
                    </span>
                  </span>
                </button>
              );
            })}
          </section>

          {selected && editDraft && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-950">{selected.name}</h2>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      selected.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
                    }`}>
                      {selected.status === "Active" ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {BATCH_19} · {getTypeLabel(selected.type)} · Kode:{" "}
                    <span className="font-mono text-slate-700">{selected.code || "—"}</span>
                    {" · "}
                    <a href={selected.reference_url || BATCH_19_REFERENCE_URL} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline">
                      Link Resmi
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleToggleStatus()}
                    disabled={isChangingStatus}
                    className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-60"
                  >
                    {isChangingStatus ? "Menyimpan..." : selected.status === "Active" ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    disabled={isDeleting}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 disabled:opacity-60"
                  >
                    <Trash2 size={13} />
                    Hapus
                  </button>
                </div>
              </div>

              {confirmDelete && (
                <div role="alertdialog" aria-label="Konfirmasi hapus beasiswa" className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3">
                  <p className="text-sm text-rose-800">
                    Hapus <strong>{selected.name}</strong> dari database?
                  </p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
                      Batal
                    </button>
                    <button type="button" onClick={() => void handleDelete()} disabled={isDeleting} className="rounded-md bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-60">
                      {isDeleting ? "Menghapus..." : "Ya, Hapus"}
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <StatCard label="Harga Akhir (DB)" value={formatRupiah(Number(selected.price))} />
                <StatCard
                  label="Harga Asli / Diskon"
                  value={`${formatRupiah(Number(selected.original_price))} · ${selected.discount}%`}
                />
                <StatCard label="Kuota Penerima (DB)" value={`${selected.quota} kursi (${getTypeLabel(selected.type)})`} />
              </div>

              {notice?.kind === "error" && (
                <p role="alert" className="mt-3 rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{notice.text}</p>
              )}
              {notice?.kind === "success" && (
                <p role="status" className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{notice.text}</p>
              )}

              <ScholarshipEditor
                draft={editDraft}
                onChange={setEditDraft}
                onSubmit={handleSave}
                typeOptions={SCHOLARSHIP_TYPE_OPTIONS}
                isSaving={isSaving}
                submitLabel="Simpan Perubahan"
                error={null}
              />
            </section>
          )}
        </main>
      )}

      {newDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) setNewDraft(null);
          }}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="create-scholarship-title" className="my-auto w-full max-w-3xl rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 id="create-scholarship-title" className="text-lg font-semibold text-slate-950">Tambah Skema Beasiswa</h2>
                <p className="mt-0.5 text-xs text-slate-500">Batch 19 · Pilih salah satu dari tiga kategori resmi</p>
              </div>
              <button type="button" onClick={() => setNewDraft(null)} disabled={isSaving} aria-label="Tutup" className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-50">
                Tutup
              </button>
            </div>
            <ScholarshipEditor
              draft={newDraft}
              onChange={setNewDraft}
              onSubmit={handleCreate}
              typeOptions={SCHOLARSHIP_TYPE_OPTIONS}
              isSaving={isSaving}
              submitLabel="Buat Beasiswa"
              error={formError}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-sky-800">{value}</p>
    </div>
  );
}

function ScholarshipEditor({
  draft,
  onChange,
  onSubmit,
  typeOptions,
  isSaving,
  submitLabel,
  error,
}: {
  draft: ScholarshipDraft;
  onChange: (draft: ScholarshipDraft) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  typeOptions: typeof SCHOLARSHIP_TYPE_OPTIONS;
  isSaving: boolean;
  submitLabel: string;
  error: string | null;
}) {
  const update = <K extends keyof ScholarshipDraft>(key: K, value: ScholarshipDraft[K]) =>
    onChange({ ...draft, [key]: value });
  const previewPrice = calculateDiscountedPrice(
    Number(draft.originalPrice),
    Number(draft.discount),
  );

  return (
    <form onSubmit={onSubmit} className="space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">Edit Data Beasiswa</h3>
        <span className="text-xs text-slate-600">
          Pratinjau harga akhir: <strong className="text-sky-800">{formatRupiah(previewPrice)}</strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs font-medium text-slate-700">
          Nama Beasiswa
          <input required value={draft.name} onChange={(event) => update("name", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Kategori Beasiswa
          <select value={draft.type} onChange={(event) => update("type", event.target.value as ScholarshipTypeKey)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
            {typeOptions.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
          </select>
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Harga Asli (Rp)
          <input required type="number" min="0" step="1" value={draft.originalPrice} onChange={(event) => update("originalPrice", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Diskon (%)
          <input required type="number" min="0" max="100" step="1" value={draft.discount} onChange={(event) => update("discount", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Jumlah Penerima
          <input required type="number" min="1" step="1" value={draft.quota} onChange={(event) => update("quota", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Kategori Peserta
          <select value={draft.category} onChange={(event) => update("category", event.target.value as ScholarshipCategoryKey)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm">
            {SCHOLARSHIP_CATEGORY_OPTIONS.map((option) => <option key={option.key} value={option.key}>{option.label}</option>)}
          </select>
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Tanggal Mulai Program
          <input required type="date" value={draft.startDate} onChange={(event) => update("startDate", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-slate-700">
          Tanggal Akhir Program
          <input type="date" min={draft.startDate || undefined} value={draft.endDate} onChange={(event) => update("endDate", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
          Link Referensi Resmi
          <input type="url" value={draft.referenceUrl} onChange={(event) => update("referenceUrl", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm" />
        </label>
        <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
          Fasilitas &amp; Paket Beasiswa (satu item per baris)
          <textarea rows={4} value={draft.benefitsText} onChange={(event) => update("benefitsText", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5" />
        </label>
        <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
          Syarat &amp; Kelayakan (satu item per baris)
          <textarea rows={4} value={draft.eligibilityText} onChange={(event) => update("eligibilityText", event.target.value)} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5" />
        </label>
      </div>

      {error && <p role="alert" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      <div className="sticky bottom-0 z-10 -mx-5 flex justify-end border-t border-slate-100 bg-white/95 px-5 pb-1 pt-3 backdrop-blur">
        <button type="submit" disabled={isSaving} className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60">
          {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          {isSaving ? "Menyimpan..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
