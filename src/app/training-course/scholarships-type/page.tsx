"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
<<<<<<< HEAD
import { ExternalLink, Loader2, Plus, Save, Trash2 } from "lucide-react";
=======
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
>>>>>>> origin/production
import {
  SCHOLARSHIP_CATEGORY_OPTIONS,
  SCHOLARSHIP_TYPE_OPTIONS,
  calculateDiscountedPrice,
  createScholarship,
  deleteScholarship,
  formatDateRange,
  formatRupiah,
  getScholarships,
<<<<<<< HEAD
  getScholarshipTypeKey,
=======
>>>>>>> origin/production
  toScholarshipCategoryKey,
  toScholarshipTypeKey,
  updateScholarship,
  type CreateScholarshipPayload,
  type Scholarship,
  type ScholarshipCategoryKey,
  type ScholarshipTypeKey,
} from "@/services/scholarshipService";
<<<<<<< HEAD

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
=======
import ProgramTracksManager from "@/components/training-course/ProgramTracksManager";
import {
  ConfirmDeleteModal,
  SuccessModal,
} from "@/components/training-course/FeedbackModals";

const BATCH_19_REFERENCE_URL = "https://maritimmuda.id/beasiswa-cbec19";

const defaultBatch19Eligibility = [
  "WNI berusia 18-40 tahun",
  "Membuat Kartu Tanda Anggota (e-KTA) Maritim Muda Nusantara secara gratis melalui website hub.maritimmuda.id (Diprioritaskan)",
  "Melakukan klik repost dan mention 3 orang teman pada kolom komentar postingan Beasiswa International Blue Economist Certification Training Course - Batch 19 di Instagram feed akun @maritimmuda.id",
  "Mengisi formulir pendaftaran online",
  "Mengikuti seluruh rangkaian proses seleksi beasiswa",
];

const defaultBatch19Benefits = [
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
    batch_label: "Batch 19",
    type: "fully",
    category: "individual",
    original_price: 1799900,
    discount: 100,
    quota: 15,
    benefits: defaultBatch19Benefits,
    eligibility: defaultBatch19Eligibility,
    reference_url: BATCH_19_REFERENCE_URL,
  },
  {
    name: "CBEc Batch 19 - Partial Funded A",
    date: "2026-12-29",
    end_date: "2027-02-05",
    batch_label: "Batch 19",
    type: "partial_a",
    category: "individual",
    original_price: 1299900,
    discount: 0,
    quota: 10,
    benefits: defaultBatch19Benefits,
    eligibility: defaultBatch19Eligibility,
    reference_url: BATCH_19_REFERENCE_URL,
  },
  {
    name: "CBEc Batch 19 - Partial Funded B",
    date: "2026-12-29",
    end_date: "2027-02-05",
    batch_label: "Batch 19",
    type: "partial_b",
    category: "individual",
    original_price: 1799900,
    discount: 0,
    quota: 5,
    benefits: defaultBatch19Benefits,
    eligibility: defaultBatch19Eligibility,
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
>>>>>>> origin/production
  benefitsText: string;
  eligibilityText: string;
};

<<<<<<< HEAD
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
=======
const emptyNewDraft: ScholarshipDraft = {
  name: "",
  batch_label: "Batch 19",
  date: "2026-12-29",
  end_date: "2027-02-05",
  type: "partial_a",
  category: "individual",
  original_price: "1299900",
  discount: "0",
  quota: "10",
  reference_url: BATCH_19_REFERENCE_URL,
  benefitsText: defaultBatch19Benefits.join("\n"),
  eligibilityText: defaultBatch19Eligibility.join("\n"),
};

function getApiErrorMessage(error: unknown, fallback: string): string {
>>>>>>> origin/production
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

<<<<<<< HEAD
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

=======
function parseLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function toDraft(scholarship: Scholarship): ScholarshipDraft {
  return {
    name: scholarship.name,
    batch_label: scholarship.batch_label ?? "",
    date: scholarship.date ? scholarship.date.slice(0, 10) : "2026-12-29",
    end_date: scholarship.end_date ? scholarship.end_date.slice(0, 10) : "",
    type: toScholarshipTypeKey(scholarship.type),
    category: toScholarshipCategoryKey(scholarship.category),
    original_price: String(Number(scholarship.original_price ?? 0)),
    discount: String(Number(scholarship.discount ?? 0)),
    quota: String(Number(scholarship.quota ?? 0)),
    reference_url: scholarship.reference_url ?? "",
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

>>>>>>> origin/production
export default function ScholarshipsTypePage() {
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ScholarshipDraft | null>(null);
<<<<<<< HEAD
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
=======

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
  const [newDraft, setNewDraft] = useState<ScholarshipDraft>(emptyNewDraft);
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState("");
  const [activeTab, setActiveTab] = useState<"scholarships" | "programs">("scholarships");
  const [batchFilter, setBatchFilter] = useState<string>("Batch 19");

  const fetchScholarships = useCallback(async (preferredId?: number | null) => {
>>>>>>> origin/production
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await getScholarships();
<<<<<<< HEAD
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
=======
      const sorted = [...data].sort((a, b) => a.id - b.id);
      setScholarships(sorted);
      setSelectedId((prev) => {
        const target = preferredId ?? prev;
        if (target && sorted.some((item) => item.id === target)) return target;
        return sorted[0]?.id ?? null;
      });
    } catch (error: unknown) {
      setLoadError(
        getApiErrorMessage(error, "Gagal memuat data tipe beasiswa dari server."),
      );
>>>>>>> origin/production
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchScholarships();
  }, [fetchScholarships]);
<<<<<<< HEAD

  useEffect(() => {
    setEditDraft(selected ? toDraft(selected) : null);
    setConfirmDelete(false);
  }, [selected]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
=======

  const batchOptions = useMemo(() => {
    const labels = new Set<string>();
    for (const item of scholarships) {
      const label = (item.batch_label ?? "").trim();
      if (label && label.toLowerCase() !== "batch 19") labels.add(label);
    }
    return ["ALL", "Batch 19", ...Array.from(labels).sort((a, b) => a.localeCompare(b))];
  }, [scholarships]);

  const filteredScholarships = useMemo(() => {
    if (batchFilter === "ALL") return scholarships;
    return scholarships.filter(
      (item) =>
        (item.batch_label ?? "").trim().toLowerCase() === batchFilter.toLowerCase(),
    );
  }, [batchFilter, scholarships]);

  const selected = useMemo(
    () =>
      filteredScholarships.find((item) => item.id === selectedId) ??
      filteredScholarships[0] ??
      null,
    [filteredScholarships, selectedId],
  );

  useEffect(() => {
    setEditDraft(selected ? toDraft(selected) : null);
    setConfirmDelete(false);
  }, [selected]);

  const missingPresets = useMemo(() => {
    const existingTypes = new Set<ScholarshipTypeKey>();
    for (const item of scholarships) {
      if ((item.batch_label ?? "").trim().toLowerCase() !== "batch 19") continue;
      const normalizedType = item.type.trim().toLowerCase();
      const knownType = SCHOLARSHIP_TYPE_OPTIONS.find(
        (option) =>
          option.key === normalizedType ||
          option.label.toLowerCase() === normalizedType,
      );
      if (knownType) existingTypes.add(knownType.key);
    }
    return BATCH_19_PRESETS.filter((preset) => !existingTypes.has(preset.type));
  }, [scholarships]);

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

  const handleSaveChanges = async (event: FormEvent<HTMLFormElement>) => {
>>>>>>> origin/production
    event.preventDefault();
    if (!selected || !editDraft) return;

    const validationError = validateDraft(editDraft);
    if (validationError) {
<<<<<<< HEAD
      setNotice({ kind: "error", text: validationError });
=======
      setActionNotice({ kind: "error", text: validationError });
>>>>>>> origin/production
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

<<<<<<< HEAD
  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newDraft) return;

=======
    setIsSaving(true);
    setActionNotice(null);
    try {
      const updated = await updateScholarship(selected.id, {
        name: editDraft.name.trim(),
        batch_label: editDraft.batch_label.trim() || null,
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
      setScholarships(remaining);
      setSelectedId(remaining[0]?.id ?? null);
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
>>>>>>> origin/production
    const validationError = validateDraft(newDraft);
    if (validationError) {
      setFormError(validationError);
      return;
    }
<<<<<<< HEAD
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
=======

    setIsCreating(true);
    setFormError("");
    try {
      const created = await createScholarship({
        name: newDraft.name.trim(),
        batch_label: newDraft.batch_label.trim() || null,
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
      setNewDraft(emptyNewDraft);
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
        const created = await createScholarship(preset);
        createdList.push(created);
      }
      setScholarships((current) => [...current, ...createdList]);
      if (createdList[0]) setSelectedId(createdList[0].id);
      setActionNotice(null);
      setSuccessPopup({
        title: "Preset berhasil ditambahkan",
        description: `${createdList.length} skema resmi CBEc Batch 19 berhasil disimpan ke database.`,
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
>>>>>>> origin/production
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
<<<<<<< HEAD
            Kelola tiga kategori resmi Batch 19. Data batch lain tetap terpisah.
            {" "}
=======
            Seluruh harga, diskon, kuota, fasilitas, syarat, kategori, dan status disimpan langsung di database backend.{" "}
>>>>>>> origin/production
            <a
              href={BATCH_19_REFERENCE_URL}
              target="_blank"
              rel="noreferrer"
<<<<<<< HEAD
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
=======
              className="inline-flex items-center gap-1 font-medium text-sky-700 hover:text-sky-800 hover:underline"
            >
              Referensi resmi Batch 19
              <ExternalLink size={13} />
            </a>
          </p>
        </div>

        {activeTab === "scholarships" && (
        <div className="flex flex-wrap items-center gap-2">
          {missingPresets.length > 0 && !isLoading && !loadError && (
            <button
              type="button"
              onClick={handleSyncPresets}
              disabled={isSyncingPresets}
              className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-sky-800 transition hover:bg-sky-50 disabled:opacity-60"
            >
              {isSyncingPresets ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <RefreshCw size={15} />
              )}
              Tambah Preset Batch 19 ({missingPresets.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setFormError("");
              setNewDraft(emptyNewDraft);
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
          >
            <Plus size={16} />
            Tambah Tipe
          </button>
        </div>
        )}
      </header>

      <div className="mb-5 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("scholarships")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            activeTab === "scholarships"
              ? "bg-sky-700 text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Skema Beasiswa ({filteredScholarships.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("programs")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
            activeTab === "programs"
              ? "bg-sky-700 text-white shadow-sm"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          Jalur Program &amp; Isi Card
        </button>
      </div>

      {activeTab === "programs" ? (
        <ProgramTracksManager />
      ) : (
        <>

      {actionNotice && (
        <div
          role="status"
          className={`mb-4 rounded-lg border px-4 py-2.5 text-sm ${
            actionNotice.kind === "success"
>>>>>>> origin/production
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
<<<<<<< HEAD
          {notice.text}
        </p>
      )}

      {loadError && (
        <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
=======
          {actionNotice.text}
        </div>
      )}

      {loadError && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
>>>>>>> origin/production
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void fetchScholarships()}
<<<<<<< HEAD
            className="rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold"
          >
=======
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <RefreshCw size={13} />
>>>>>>> origin/production
            Coba Lagi
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
          <Loader2 size={18} className="mr-2 animate-spin text-sky-700" />
<<<<<<< HEAD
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
=======
          Memuat data tipe beasiswa dari backend...
        </div>
      ) : filteredScholarships.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">
            {scholarships.length === 0
              ? "Belum ada data tipe beasiswa di backend"
              : `Belum ada skema untuk ${batchFilter === "ALL" ? "filter ini" : batchFilter}`}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Data batch lain tetap tersimpan. Tambahkan tiga skema resmi CBEc Batch 19 atau buat tipe baru secara manual.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {missingPresets.length > 0 && (
              <button
                type="button"
                onClick={handleSyncPresets}
                disabled={isSyncingPresets}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
              >
                {isSyncingPresets ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <RefreshCw size={15} />
                )}
                Muat Preset CBEc Batch 19
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setFormError("");
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Plus size={15} />
              Tambah Manual
            </button>
          </div>
        </div>
      ) : (
        <main className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.3fr)]">
          <section aria-label="Daftar tipe beasiswa" className="space-y-2.5">
            {batchOptions.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {batchOptions.map((option) => {
                  const active = batchFilter === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setBatchFilter(option);
                        setActionNotice(null);
                      }}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                        active
                          ? "bg-sky-700 text-white"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {option === "ALL" ? `Semua (${scholarships.length})` : option}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-2">
              {filteredScholarships.map((item) => {
              const isSelected = item.id === selected?.id;
              const isActive = item.status === "Active";

>>>>>>> origin/production
              return (
                <button
                  key={item.id}
                  type="button"
<<<<<<< HEAD
                  onClick={() => {
                    setSelectedId(item.id);
                    setNotice(null);
                    setConfirmDelete(false);
                  }}
                  aria-pressed={isSelected}
                  className={`w-full rounded-xl border bg-white p-3.5 text-left transition ${
                    isSelected ? "border-sky-700 ring-1 ring-sky-700" : "border-slate-200 hover:border-sky-300"
=======
                  onClick={() => selectItem(item)}
                  aria-pressed={isSelected}
                  className={`w-full rounded-xl border bg-white p-3.5 text-left transition ${
                    isSelected
                      ? "border-sky-700 ring-1 ring-sky-700"
                      : "border-slate-200 hover:border-sky-300"
>>>>>>> origin/production
                  }`}
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
<<<<<<< HEAD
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
=======
                      <span className="block truncate text-sm font-semibold text-slate-900">
                        {item.name}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-slate-500">
                        {item.batch_label ? `${item.batch_label} · ` : ""}
                        {item.type} · {formatDateRange(item.date, item.end_date)}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isActive ? "Aktif" : "Nonaktif"}
                    </span>
                  </span>
                  <span className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-sky-800">
                      {formatRupiah(Number(item.price))}
                    </span>
                    <span className="shrink-0 text-slate-500">
                      {item.discount > 0 ? `Diskon ${item.discount}% · ` : ""}
                      Kuota {item.quota ?? 0}
>>>>>>> origin/production
                    </span>
                  </span>
                </button>
              );
            })}
<<<<<<< HEAD
          </section>
=======
            </div>
          </section>

          {selected && editDraft && (
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-950">
                      {selected.name}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        selected.status === "Active"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {selected.status === "Active" ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Kode:{" "}
                    <span className="font-mono text-slate-700">{selected.code}</span>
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
                    className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
                  >
                    {selected.status === "Active" ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100"
                  >
                    <Trash2 size={13} />
                    Hapus
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Harga Akhir (DB)</p>
                  <p className="mt-1 text-base font-bold text-sky-800">
                    {formatRupiah(Number(selected.price))}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Harga Asli / Diskon</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {formatRupiah(Number(selected.original_price))} · {selected.discount}%
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs text-slate-500">Kuota Penerima (DB)</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {selected.quota ?? 0} kursi ({selected.type})
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleSaveChanges}
                className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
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
                      placeholder="Contoh: Batch 20"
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
                    Tipe Beasiswa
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
                      placeholder="https://maritimmuda.id/beasiswa-cbec19"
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

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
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
                      setEditDraft(toDraft(selected));
                      setActionNotice(null);
                    }}
                    className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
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
                        <span>{benefit}</span>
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
                        <span>{requirement}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
        </main>
      )}
>>>>>>> origin/production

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
<<<<<<< HEAD
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3"
=======
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4"
>>>>>>> origin/production
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) setNewDraft(null);
          }}
        >
<<<<<<< HEAD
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
=======
          <form
            onSubmit={handleCreate}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-scholarship-type-title"
            className="my-auto w-full max-w-lg rounded-xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2
                id="add-scholarship-type-title"
                className="text-lg font-semibold text-slate-950"
              >
                Tambah Tipe Beasiswa
              </h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Tutup"
                className="rounded-md p-1.5 text-slate-500 transition hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700">
                  Nama Beasiswa
                  <input
                    required
                    value={newDraft.name}
                    onChange={(event) =>
                      setNewDraft({ ...newDraft, name: event.target.value })
                    }
                    placeholder="Contoh: CBEc Batch 20 - Partial Funded A"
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
                    placeholder="Contoh: Batch 20"
                    className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-slate-700">
                  Tipe Beasiswa
                  <select
                    value={newDraft.type}
                    onChange={(event) =>
                      setNewDraft({
                        ...newDraft,
                        type: event.target.value as ScholarshipTypeKey,
                      })
                    }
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                  placeholder="https://maritimmuda.id/beasiswa-cbec19"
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

            <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:opacity-60"
              >
                {isCreating && <Loader2 size={14} className="animate-spin" />}
                {isCreating ? "Menyimpan..." : "Tambah Tipe"}
              </button>
            </div>
          </form>
>>>>>>> origin/production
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
