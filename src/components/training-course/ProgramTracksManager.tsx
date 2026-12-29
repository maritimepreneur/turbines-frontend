"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import { Loader2, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import {
  PROGRAM_BADGE_OPTIONS,
  PROGRAM_ICON_OPTIONS,
  createTrainingProgram,
  deleteTrainingProgram,
  getProgramBadgeClass,
  getTrainingPrograms,
  updateTrainingProgram,
  type ProgramBadgeColor,
  type ProgramIconKey,
  type TimelineItem,
  type TrainingProgram,
} from "@/services/trainingProgramService";
import { formatDateRange } from "@/services/scholarshipService";
import {
  ConfirmDeleteModal,
  SuccessModal,
} from "@/components/training-course/FeedbackModals";

type ProgramDraft = {
  name: string;
  level: string;
  duration: string;
  seats: string;
  icon_key: ProgramIconKey;
  badge_color: ProgramBadgeColor;
  description: string;
  highlightsText: string;
  summary: string;
  batch_label: string;
  start_date: string;
  end_date: string;
  reference_url: string;
  benefitsText: string;
  eligibilityText: string;
  modulesText: string;
  selectionTimelineText: string;
  trainingTimelineText: string;
  is_active: boolean;
};

const emptyDraft: ProgramDraft = {
  name: "",
  level: "Pemula / Dasar",
  duration: "8 Minggu",
  seats: "10",
  icon_key: "sparkles",
  badge_color: "indigo",
  description: "",
  highlightsText: "",
  summary: "",
  batch_label: "Batch 20",
  start_date: "2026-12-29",
  end_date: "2027-02-05",
  reference_url: "https://maritimmuda.id/beasiswa-cbec19",
  benefitsText: "",
  eligibilityText: "",
  modulesText: "",
  selectionTimelineText: "",
  trainingTimelineText: "",
  is_active: true,
};

function getApiError(error: unknown, fallback: string): string {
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

function formatTimelineLines(items: TimelineItem[] | undefined): string {
  return (items ?? []).map((item) => `${item.label} | ${item.date}`).join("\n");
}

function parseTimelineLines(text: string): TimelineItem[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, ...rest] = line.split("|");
      return {
        label: (label ?? "").trim(),
        date: rest.join("|").trim(),
      };
    })
    .filter((item) => item.label);
}

function toDraft(program: TrainingProgram): ProgramDraft {
  return {
    name: program.name,
    level: program.level ?? "",
    duration: program.duration ?? "",
    seats: String(program.seats ?? 0),
    icon_key: program.icon_key ?? "graduation",
    badge_color: program.badge_color ?? "emerald",
    description: program.description ?? "",
    highlightsText: (program.highlights ?? []).join("\n"),
    summary: program.summary ?? "",
    batch_label: program.batch_label ?? "",
    start_date: program.start_date ? program.start_date.slice(0, 10) : "",
    end_date: program.end_date ? program.end_date.slice(0, 10) : "",
    reference_url: program.reference_url ?? "",
    benefitsText: (program.benefits ?? []).join("\n"),
    eligibilityText: (program.eligibility ?? []).join("\n"),
    modulesText: (program.modules ?? []).join("\n"),
    selectionTimelineText: formatTimelineLines(program.selection_timeline),
    trainingTimelineText: formatTimelineLines(program.training_timeline),
    is_active: program.is_active,
  };
}

function toPayload(draft: ProgramDraft) {
  return {
    name: draft.name.trim(),
    level: draft.level.trim() || null,
    duration: draft.duration.trim() || null,
    seats: Number(draft.seats),
    icon_key: draft.icon_key,
    badge_color: draft.badge_color,
    description: draft.description.trim() || null,
    highlights: parseLines(draft.highlightsText),
    summary: draft.summary.trim() || null,
    batch_label: draft.batch_label.trim() || null,
    start_date: draft.start_date || null,
    end_date: draft.end_date || null,
    reference_url: draft.reference_url.trim() || null,
    benefits: parseLines(draft.benefitsText),
    eligibility: parseLines(draft.eligibilityText),
    modules: parseLines(draft.modulesText),
    selection_timeline: parseTimelineLines(draft.selectionTimelineText),
    training_timeline: parseTimelineLines(draft.trainingTimelineText),
    is_active: draft.is_active,
  };
}

function validateDraft(draft: ProgramDraft): string | null {
  if (!draft.name.trim()) return "Nama jalur program wajib diisi.";
  const seats = Number(draft.seats);
  if (!Number.isInteger(seats) || seats < 0) {
    return "Sisa kursi harus berupa bilangan bulat 0 atau lebih.";
  }
  if (draft.start_date && draft.end_date && draft.end_date < draft.start_date) {
    return "Tanggal akhir tidak boleh lebih awal dari tanggal mulai.";
  }
  return null;
}

export default function ProgramTracksManager() {
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState<ProgramDraft | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [successPopup, setSuccessPopup] = useState<{
    title: string;
    description: string;
  } | null>(null);

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newDraft, setNewDraft] = useState<ProgramDraft>(emptyDraft);
  const [isCreating, setIsCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const fetchPrograms = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const data = await getTrainingPrograms();
      setPrograms(data);
      setSelectedId((prev) => {
        if (prev && data.some((p) => p.id === prev)) return prev;
        return data[0]?.id ?? null;
      });
    } catch (error) {
      setLoadError(getApiError(error, "Gagal memuat jalur program dari server."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchPrograms();
  }, [fetchPrograms]);

  const selected = useMemo(
    () => programs.find((p) => p.id === selectedId) ?? null,
    [programs, selectedId],
  );

  useEffect(() => {
    setEditDraft(selected ? toDraft(selected) : null);
    setConfirmDelete(false);
  }, [selected]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selected || !editDraft) return;
    const err = validateDraft(editDraft);
    if (err) {
      setNotice({ kind: "error", text: err });
      return;
    }

    setIsSaving(true);
    setNotice(null);
    try {
      const updated = await updateTrainingProgram(selected.id, toPayload(editDraft));
      setPrograms((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
      setNotice(null);
      setSuccessPopup({
        title: "Card berhasil diperbarui",
        description: `Perubahan pada card & detail "${updated.name}" berhasil disimpan ke database dan langsung tersinkron ke halaman user.`,
      });
    } catch (error) {
      setNotice({ kind: "error", text: getApiError(error, "Gagal menyimpan jalur program.") });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async () => {
    if (!selected) return;
    setNotice(null);
    try {
      const updated = await updateTrainingProgram(selected.id, {
        is_active: !selected.is_active,
      });
      setPrograms((curr) => curr.map((p) => (p.id === updated.id ? updated : p)));
      setNotice(null);
      setSuccessPopup({
        title: updated.is_active ? "Program diaktifkan" : "Program dinonaktifkan",
        description: updated.is_active
          ? `Card "${updated.name}" sekarang tampil kembali di halaman user.`
          : `Card "${updated.name}" disembunyikan dari halaman user.`,
      });
    } catch (error) {
      setNotice({ kind: "error", text: getApiError(error, "Gagal mengubah status program.") });
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    setIsDeleting(true);
    setNotice(null);
    try {
      await deleteTrainingProgram(selected.id);
      const remaining = programs.filter((p) => p.id !== selected.id);
      setPrograms(remaining);
      setSelectedId(remaining[0]?.id ?? null);
      const deletedName = selected.name;
      setConfirmDelete(false);
      setNotice(null);
      setSuccessPopup({
        title: "Jalur program berhasil dihapus",
        description: `Card "${deletedName}" telah dihapus permanen dari database.`,
      });
    } catch (error) {
      setNotice({ kind: "error", text: getApiError(error, "Gagal menghapus jalur program.") });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const err = validateDraft(newDraft);
    if (err) {
      setFormError(err);
      return;
    }

    setIsCreating(true);
    setFormError("");
    try {
      const created = await createTrainingProgram(toPayload(newDraft));
      setPrograms((curr) => [...curr, created]);
      setSelectedId(created.id);
      setNewDraft(emptyDraft);
      setIsAddOpen(false);
      setNotice(null);
      setSuccessPopup({
        title: "Jalur program berhasil ditambahkan",
        description: `Card "${created.name}" berhasil disimpan ke database dan langsung tampil di halaman user.`,
      });
    } catch (error) {
      setFormError(getApiError(error, "Gagal menambahkan jalur program."));
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Kelola seluruh <strong>card jalur program</strong> (Foundation, Specialization, Executive, atau card baru) beserta seluruh isi modal <strong>Lihat Detail</strong>.
        </p>
        <button
          type="button"
          onClick={() => {
            setFormError("");
            setNewDraft(emptyDraft);
            setIsAddOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800"
        >
          <Plus size={16} />
          Tambah Jalur Program
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className={`rounded-lg border px-4 py-2.5 text-sm ${
            notice.kind === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          {notice.text}
        </div>
      )}

      {loadError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <span>{loadError}</span>
          <button
            type="button"
            onClick={() => void fetchPrograms()}
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700"
          >
            <RefreshCw size={13} />
            Coba Lagi
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-12 text-sm text-slate-500">
          <Loader2 size={18} className="mr-2 animate-spin text-sky-700" />
          Memuat jalur program dari database...
        </div>
      ) : programs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-800">Belum ada jalur program di database.</p>
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white"
          >
            <Plus size={15} />
            Buat Card Pertama
          </button>
        </div>
      ) : (
        <main className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(260px,0.85fr)_minmax(0,1.4fr)]">
          <section className="space-y-2">
            {programs.map((item) => {
              const isSelected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setNotice(null);
                  }}
                  className={`w-full rounded-xl border bg-white p-3.5 text-left transition ${
                    isSelected
                      ? "border-sky-700 ring-1 ring-sky-700"
                      : "border-slate-200 hover:border-sky-300"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {item.duration || "—"} · {item.seats} kursi
                        {item.batch_label ? ` · ${item.batch_label}` : ""}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        item.is_active
                          ? getProgramBadgeClass(item.badge_color)
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.is_active ? item.level || "Aktif" : "Nonaktif"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    {formatDateRange(item.start_date, item.end_date)}
                  </p>
                </button>
              );
            })}
          </section>

          {selected && editDraft && (
            <form
              onSubmit={handleSave}
              className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-lg font-semibold text-slate-950">{selected.name}</h2>
                  <p className="text-xs text-slate-500">
                    Semua perubahan langsung muncul di card &amp; modal Lihat Detail halaman user.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleActive}
                    className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    {selected.is_active ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 size={13} />
                    Hapus
                  </button>
                </div>
              </div>

              <ProgramFormFields draft={editDraft} onChange={setEditDraft} />

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
                >
                  {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  {isSaving ? "Menyimpan..." : "Simpan Card & Detail"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditDraft(toDraft(selected));
                    setNotice(null);
                  }}
                  className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Reset
                </button>
              </div>
            </form>
          )}
        </main>
      )}

      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-3 sm:p-4"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsAddOpen(false);
          }}
        >
          <form
            onSubmit={handleCreate}
            className="my-auto flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-lg font-semibold text-slate-950">Tambah Card Jalur Program</h2>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <ProgramFormFields draft={newDraft} onChange={setNewDraft} />
              {formError && <p className="mt-3 text-sm text-rose-600">{formError}</p>}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60"
              >
                {isCreating && <Loader2 size={14} className="animate-spin" />}
                {isCreating ? "Menyimpan..." : "Buat Card"}
              </button>
            </div>
          </form>
        </div>
      )}

      {confirmDelete && selected && (
        <ConfirmDeleteModal
          title="Hapus jalur program?"
          itemName={selected.name}
          description="Card beserta seluruh isi detailnya akan dihapus permanen dari database."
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
    </div>
  );
}

function ProgramFormFields({
  draft,
  onChange,
}: {
  draft: ProgramDraft;
  onChange: (next: ProgramDraft) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <label className="block text-xs font-medium text-slate-700">
        Nama Program / Card
        <input
          required
          value={draft.name}
          onChange={(e) => onChange({ ...draft, name: e.target.value })}
          placeholder="Contoh: Foundation"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700">
        Label Level (Badge)
        <input
          value={draft.level}
          onChange={(e) => onChange({ ...draft, level: e.target.value })}
          placeholder="Contoh: Pemula / Dasar"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700">
        Durasi
        <input
          value={draft.duration}
          onChange={(e) => onChange({ ...draft, duration: e.target.value })}
          placeholder="Contoh: 8 Minggu"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700">
        Sisa Kursi
        <input
          required
          type="number"
          min="0"
          step="1"
          value={draft.seats}
          onChange={(e) => onChange({ ...draft, seats: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700">
        Ikon Card
        <select
          value={draft.icon_key}
          onChange={(e) => onChange({ ...draft, icon_key: e.target.value as ProgramIconKey })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        >
          {PROGRAM_ICON_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-xs font-medium text-slate-700">
        Warna Badge
        <select
          value={draft.badge_color}
          onChange={(e) => onChange({ ...draft, badge_color: e.target.value as ProgramBadgeColor })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        >
          {PROGRAM_BADGE_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
        Deskripsi Singkat Card
        <textarea
          rows={2}
          value={draft.description}
          onChange={(e) => onChange({ ...draft, description: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
        Poin Singkat di Card (satu item per baris)
        <textarea
          rows={3}
          value={draft.highlightsText}
          onChange={(e) => onChange({ ...draft, highlightsText: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700">
        Batch / Periode
        <input
          value={draft.batch_label}
          onChange={(e) => onChange({ ...draft, batch_label: e.target.value })}
          placeholder="Contoh: Batch 19"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700">
        Link Referensi Resmi
        <input
          type="url"
          value={draft.reference_url}
          onChange={(e) => onChange({ ...draft, reference_url: e.target.value })}
          placeholder="https://maritimmuda.id/beasiswa-cbec19"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700">
        Tanggal Mulai Program
        <input
          type="date"
          value={draft.start_date}
          onChange={(e) => onChange({ ...draft, start_date: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700">
        Tanggal Akhir Program
        <input
          type="date"
          min={draft.start_date || undefined}
          value={draft.end_date}
          onChange={(e) => onChange({ ...draft, end_date: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
        Ringkasan Lengkap (kotak atas modal Lihat Detail)
        <textarea
          rows={3}
          value={draft.summary}
          onChange={(e) => onChange({ ...draft, summary: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
        Paket &amp; Fasilitas Beasiswa (satu per baris)
        <textarea
          rows={4}
          value={draft.benefitsText}
          onChange={(e) => onChange({ ...draft, benefitsText: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
        Persyaratan Penerima Beasiswa (satu per baris)
        <textarea
          rows={4}
          value={draft.eligibilityText}
          onChange={(e) => onChange({ ...draft, eligibilityText: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
        Modul Pelatihan (satu per baris)
        <textarea
          rows={3}
          value={draft.modulesText}
          onChange={(e) => onChange({ ...draft, modulesText: e.target.value })}
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
        Tanggal Penting Seleksi (format: <code>Label | Tanggal</code> per baris)
        <textarea
          rows={4}
          value={draft.selectionTimelineText}
          onChange={(e) => onChange({ ...draft, selectionTimelineText: e.target.value })}
          placeholder="Pendaftaran Beasiswa | 8 - 14 Desember 2026"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>

      <label className="block text-xs font-medium text-slate-700 sm:col-span-2">
        Pelatihan &amp; Sertifikasi (format: <code>Label | Tanggal</code> per baris)
        <textarea
          rows={4}
          value={draft.trainingTimelineText}
          onChange={(e) => onChange({ ...draft, trainingTimelineText: e.target.value })}
          placeholder="Studi Lapangan (2H1M, Jakarta) | 19 - 20 Januari 2027"
          className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-xs leading-5 outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
        />
      </label>
    </div>
  );
}
