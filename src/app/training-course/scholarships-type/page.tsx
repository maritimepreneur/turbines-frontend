"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Plus, X } from "lucide-react";

type ScholarshipType = {
  id: number;
  name: string;
  coverage: string;
  summary: string;
  programs: string[];
  quota: number;
  enrolled: number;
  active: boolean;
  eligibility: string[];
};

const initialTypes: ScholarshipType[] = [
  {
    id: 1,
    name: "Beasiswa Penuh (Full Grant)",
    coverage: "100% Biaya Pelatihan + Lab Kit",
    summary: "100% Biaya · Foundation, Foundation & Spec",
    programs: ["Foundation", "Foundation & Spec"],
    quota: 25,
    enrolled: 18,
    active: true,
    eligibility: [
      "IPK minimal 3.25 atau surat rekomendasi dosen pembimbing",
      "Lulus seleksi administrasi Form Data dan wawancara teknis",
      "Berkomitmen menyelesaikan seluruh modul hingga proyek akhir",
    ],
  },
  {
    id: 2,
    name: "Beasiswa Prestasi (Merit)",
    coverage: "75% Biaya Pelatihan",
    summary: "75% Biaya · Specialization",
    programs: ["Specialization"],
    quota: 20,
    enrolled: 14,
    active: true,
    eligibility: [
      "Memiliki prestasi akademik atau non-akademik",
      "Lulus seleksi administrasi dan wawancara",
      "Berkomitmen mengikuti program sampai selesai",
    ],
  },
  {
    id: 3,
    name: "Co-Funding Mitra Industri",
    coverage: "50% Biaya oleh Mitra Industri",
    summary: "50% Mitra · Executive",
    programs: ["Executive"],
    quota: 10,
    enrolled: 6,
    active: true,
    eligibility: [
      "Memenuhi kriteria program Executive",
      "Lulus proses seleksi mitra industri",
      "Bersedia mengikuti ketentuan dari mitra",
    ],
  },
  {
    id: 4,
    name: "Subsidi Ujian & Sertifikasi",
    coverage: "Biaya Ujian 100%",
    summary: "Ujian 100% · Semua Jalur",
    programs: ["Foundation", "Specialization", "Foundation & Spec", "Executive"],
    quota: 15,
    enrolled: 9,
    active: true,
    eligibility: [
      "Terdaftar pada salah satu jalur program",
      "Menyelesaikan modul pembelajaran yang diwajibkan",
      "Memenuhi persyaratan untuk mengikuti ujian sertifikasi",
    ],
  },
];

const emptyNewType = {
  name: "",
  coverage: "",
  programs: "",
  quota: "",
};

export default function ScholarshipsTypePage() {
  const [types, setTypes] = useState(initialTypes);
  const [selectedId, setSelectedId] = useState(initialTypes[0].id);
  const [quotaDraft, setQuotaDraft] = useState(String(initialTypes[0].quota));
  const [quotaNotice, setQuotaNotice] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newType, setNewType] = useState(emptyNewType);
  const [formError, setFormError] = useState("");

  const selectedType = types.find((type) => type.id === selectedId) ?? types[0];
  const enrolledPercent = selectedType
    ? Math.round((selectedType.enrolled / selectedType.quota) * 100)
    : 0;

  const selectType = (type: ScholarshipType) => {
    setSelectedId(type.id);
    setQuotaDraft(String(type.quota));
    setQuotaNotice("");
  };

  const saveQuota = () => {
    const quota = Number(quotaDraft);
    if (!Number.isInteger(quota) || quota < selectedType.enrolled || quota < 1) {
      setQuotaNotice(`Kuota maksimal harus minimal ${selectedType.enrolled} kursi.`);
      return;
    }

    setTypes((current) =>
      current.map((type) => (type.id === selectedId ? { ...type, quota } : type)),
    );
    setQuotaNotice("Kuota berhasil disimpan.");
  };

  const addType = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const quota = Number(newType.quota);
    const programs = newType.programs
      .split(",")
      .map((program) => program.trim())
      .filter(Boolean);

    if (!Number.isInteger(quota) || quota < 1 || programs.length === 0) {
      setFormError("Isi kuota dengan angka lebih dari 0 dan minimal satu jalur program.");
      return;
    }

    const created: ScholarshipType = {
      id: Date.now(),
      name: newType.name.trim(),
      coverage: newType.coverage.trim(),
      summary: `${newType.coverage.trim()} · ${programs.join(", ")}`,
      programs,
      quota,
      enrolled: 0,
      active: true,
      eligibility: [
        "Memenuhi persyaratan administrasi program",
        "Lulus proses seleksi yang berlaku",
        "Berkomitmen menyelesaikan seluruh modul",
      ],
    };

    setTypes((current) => [...current, created]);
    setSelectedId(created.id);
    setQuotaDraft(String(created.quota));
    setQuotaNotice("");
    setNewType(emptyNewType);
    setFormError("");
    setIsAddModalOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f5f8fe] text-slate-900">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 sm:text-sm">
            Training Course /{" "}
            <span className="font-medium text-slate-700">Scholarships Type</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Tipe &amp; Skema Beasiswa
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Pilih salah satu tipe di sebelah kiri untuk melihat detail cakupan, kuota, dan syarat kelayakannya.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError("");
            setIsAddModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800"
        >
          <Plus size={16} />
          Tambah Tipe
        </button>
      </header>

      <main className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.3fr)]">
        <section aria-label="Daftar tipe beasiswa" className="space-y-2">
          {types.map((type) => {
            const isSelected = type.id === selectedId;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => selectType(type)}
                aria-pressed={isSelected}
                className={`w-full rounded-xl border bg-white p-3 text-left transition ${
                  isSelected
                    ? "border-sky-700 ring-1 ring-sky-700"
                    : "border-slate-200 hover:border-sky-300"
                }`}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{type.name}</span>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                      type.active
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {type.active ? "Aktif" : "Nonaktif"}
                  </span>
                </span>
                <span className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-sky-800">{type.summary}</span>
                  <span className="shrink-0 text-slate-500">
                    {type.enrolled}/{type.quota} kursi
                  </span>
                </span>
              </button>
            );
          })}
        </section>

        {selectedType && (
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="border-b border-slate-100 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-slate-950">{selectedType.name}</h2>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                    selectedType.active
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {selectedType.active ? "Aktif" : "Nonaktif"}
                </span>
              </div>
              <p className="mt-1 text-sm leading-5 text-slate-600">
                {selectedType.coverage} untuk mahasiswa yang memenuhi kriteria dan lolos tahap seleksi.
              </p>
              <button
                type="button"
                onClick={() =>
                  setTypes((current) =>
                    current.map((type) =>
                      type.id === selectedId ? { ...type, active: !type.active } : type,
                    ),
                  )
                }
                className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                {selectedType.active ? "Nonaktifkan Tipe" : "Aktifkan Tipe"}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Cakupan Biaya</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">{selectedType.coverage}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Jalur Berlaku</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {selectedType.programs.join(", ")}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Kuota Terisi</p>
                <p className="mt-1 text-sm font-semibold text-sky-800">
                  {selectedType.enrolled} / {selectedType.quota} kursi ({enrolledPercent}%)
                </p>
              </div>
            </div>

            <div className="mt-4">
              <h3 className="text-sm font-medium text-slate-800">Syarat &amp; Kelayakan</h3>
              <ul className="mt-2 space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
                {selectedType.eligibility.map((requirement) => (
                  <li key={requirement} className="flex items-start gap-2 text-xs leading-5 text-slate-600">
                    <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-sky-700" />
                    <span>{requirement}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <label htmlFor="scholarship-quota" className="block text-xs text-slate-500">
                Ubah Kuota Maksimal
              </label>
              <div className="mt-1 flex flex-wrap items-start gap-2">
                <input
                  id="scholarship-quota"
                  type="number"
                  min={selectedType.enrolled}
                  step={1}
                  value={quotaDraft}
                  onChange={(event) => {
                    setQuotaDraft(event.target.value);
                    setQuotaNotice("");
                  }}
                  className="w-24 rounded-md border border-slate-200 px-2.5 py-1.5 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
                <button
                  type="button"
                  onClick={saveQuota}
                  className="rounded-md bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-800"
                >
                  Simpan Kuota
                </button>
                {quotaNotice && (
                  <p
                    role="status"
                    className={`basis-full text-xs ${
                      quotaNotice.startsWith("Kuota berhasil")
                        ? "text-emerald-700"
                        : "text-red-600"
                    }`}
                  >
                    {quotaNotice}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsAddModalOpen(false);
          }}
        >
          <form
            onSubmit={addType}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-scholarship-type-title"
            className="w-full max-w-lg rounded-xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 id="add-scholarship-type-title" className="text-lg font-semibold text-slate-950">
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

            <div className="space-y-4 p-5">
              <label className="block text-sm font-medium text-slate-700">
                Nama Tipe
                <input
                  required
                  value={newType.name}
                  onChange={(event) => setNewType({ ...newType, name: event.target.value })}
                  placeholder="Contoh: Beasiswa Prestasi"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Cakupan Biaya
                <input
                  required
                  value={newType.coverage}
                  onChange={(event) => setNewType({ ...newType, coverage: event.target.value })}
                  placeholder="Contoh: 100% Biaya Pelatihan"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Jalur Program
                <input
                  required
                  value={newType.programs}
                  onChange={(event) => setNewType({ ...newType, programs: event.target.value })}
                  placeholder="Pisahkan beberapa jalur dengan koma"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Kuota Maksimal
                <input
                  required
                  type="number"
                  min="1"
                  step="1"
                  value={newType.quota}
                  onChange={(event) => setNewType({ ...newType, quota: event.target.value })}
                  placeholder="Contoh: 25"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
              {formError && <p role="alert" className="text-sm text-red-600">{formError}</p>}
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
                className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800"
              >
                Tambah Tipe
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
