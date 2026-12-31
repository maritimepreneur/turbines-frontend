"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import axios from "axios";
import axiosInstance from "@/lib/axios";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";

type FieldKey =
  | "emailAddress"
  | "namaLengkap"
  | "nomorWhatsApp"
  | "tempatLahir"
  | "tanggalLahir"
  | "jenisKelamin"
  | "alamatKtp"
  | "alamatDomisili"
  | "pendidikanTerakhir"
  | "programStudiTerakhir"
  | "statusPendidikanTerakhir"
  | "institusiPendidikanTerakhir"
  | "asalInstansi"
  | "esaiMotivasi";

type FormValues = Record<FieldKey, string>;
const maxCvSizeBytes = 10 * 1024 * 1024;

type FieldDefinition = {
  key: FieldKey;
  label: string;
  placeholder?: string;
  type?: "text" | "email" | "tel" | "date";
  options?: string[];
  wide?: boolean;
  multiline?: boolean;
};

const initialForm: FormValues = {
  emailAddress: "",
  namaLengkap: "",
  nomorWhatsApp: "",
  tempatLahir: "",
  tanggalLahir: "",
  jenisKelamin: "",
  alamatKtp: "",
  alamatDomisili: "",
  pendidikanTerakhir: "",
  programStudiTerakhir: "",
  statusPendidikanTerakhir: "",
  institusiPendidikanTerakhir: "",
  asalInstansi: "",
  esaiMotivasi: "",
};

const steps: { title: string; fields: FieldDefinition[] }[] = [
  {
    title: "Data Diri & Kontak",
    fields: [
      { key: "emailAddress", label: "Email Address", placeholder: "nama@email.com", type: "email" },
      { key: "namaLengkap", label: "Nama Lengkap", placeholder: "Masukkan nama lengkap sesuai KTP", wide: true },
      { key: "nomorWhatsApp", label: "Nomor WhatsApp", placeholder: "Contoh: 081234567890", type: "tel" },
      { key: "tempatLahir", label: "Tempat Lahir", placeholder: "Contoh: Surabaya" },
      { key: "tanggalLahir", label: "Tanggal Lahir", type: "date" },
      { key: "jenisKelamin", label: "Jenis Kelamin", placeholder: "Pilih jenis kelamin", options: ["Laki-laki", "Perempuan"] },
    ],
  },
  {
    title: "Alamat & Pendidikan",
    fields: [
      { key: "alamatKtp", label: "Alamat Sesuai KTP", placeholder: "Masukkan alamat lengkap sesuai KTP", wide: true },
      { key: "alamatDomisili", label: "Alamat Domisili", placeholder: "Masukkan alamat tempat tinggal saat ini", wide: true },
      { key: "pendidikanTerakhir", label: "Pendidikan Terakhir", placeholder: "Contoh: S1" },
      { key: "programStudiTerakhir", label: "Jurusan/Program Keahlian/Program Studi Pendidikan Terakhir", placeholder: "Masukkan jurusan atau program studi", wide: true },
      { key: "statusPendidikanTerakhir", label: "Status Pendidikan Terakhir", placeholder: "Contoh: Lulus atau Sedang Menempuh" },
      { key: "institusiPendidikanTerakhir", label: "Institusi Pendidikan Terakhir (Nama Sekolah/Perguruan Tinggi)", placeholder: "Masukkan nama institusi", wide: true },
    ],
  },
  {
    title: "Instansi & Dokumen",
    fields: [
      { key: "asalInstansi", label: "Asal Instansi (Nama Perusahaan, Perguruan Tinggi, atau Organisasi)", placeholder: "Masukkan asal instansi", wide: true },
      { key: "esaiMotivasi", label: "Esai Motivasi", placeholder: "Ceritakan motivasi mengikuti International Blue Economist Certification Training Course Batch 19 dan pengetahuan Anda tentang Ekonomi Biru.", multiline: true, wide: true },
    ],
  },
];

const totalFields = steps.reduce((total, step) => total + step.fields.length, 0) + 1;

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: FieldDefinition;
  value: string;
  onChange: (value: string) => void;
}) {
  const controlClass =
    "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-100";

  return (
    <label className={field.wide ? "sm:col-span-2" : ""}>
      <span className="mb-1.5 block text-xs font-medium text-slate-800">{field.label}</span>
      {field.options ? (
        <select
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`${controlClass} ${value ? "" : "text-slate-400"}`}
        >
          <option value="" disabled>
            {field.placeholder ?? "Pilih"}
          </option>
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      ) : field.multiline ? (
        <textarea
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          rows={7}
          className={`${controlClass} h-auto min-h-36 resize-y py-3`}
        />
      ) : (
        <input
          required
          type={field.type ?? "text"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          className={controlClass}
        />
      )}
    </label>
  );
}

export default function ScholarshipRegistrationModal({
  programName,
  batchNumber,
  onClose,
}: {
  programName: string;
  batchNumber: number | null;
  onClose: () => void;
}) {
  const [form, setForm] = useState<FormValues>(initialForm);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [activeStep, setActiveStep] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [whatsappNotificationsOptIn, setWhatsappNotificationsOptIn] = useState(false);

  const filledCount = useMemo(
    () => Object.values(form).filter((value) => value.trim() !== "").length + (cvFile ? 1 : 0),
    [cvFile, form],
  );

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (activeStep < steps.length - 1) {
      setActiveStep((current) => current + 1);
      return;
    }

    if (filledCount < totalFields) {
      const firstIncompleteStep = steps.findIndex((step) =>
        step.fields.some((field) => !form[field.key].trim()),
      );
      setActiveStep(firstIncompleteStep < 0 ? steps.length - 1 : firstIncompleteStep);
      setMessage("Lengkapi semua kolom sebelum mengirim pendaftaran.");
      return;
    }

    if (!cvFile) {
      setActiveStep(steps.length - 1);
      setMessage("Unggah CV dalam format PDF sebelum mengirim pendaftaran.");
      return;
    }

    if (batchNumber === null) {
      setMessage("Tidak ada batch aktif. Pendaftaran belum dapat dikirim.");
      return;
    }

    setIsSubmitting(true);
    setMessage("");
    try {
      const payload = new FormData();
      const fields = {
        batch_number: batchNumber,
        timestamp: new Date().toISOString(),
        nama_lengkap: form.namaLengkap,
        nomor_whatsapp: form.nomorWhatsApp,
        tempat_lahir: form.tempatLahir,
        tanggal_lahir: form.tanggalLahir,
        jenis_kelamin: form.jenisKelamin,
        email_aktif: form.emailAddress,
        alamat_lengkap: form.alamatDomisili,
        alamat_ktp: form.alamatKtp,
        domisili: form.alamatDomisili,
        jenjang_pendidikan: form.pendidikanTerakhir,
        instansi_pendidikan_akhir: form.institusiPendidikanTerakhir,
        pendaftaran: programName,
        prodi: form.programStudiTerakhir,
        status_pendidikan: form.statusPendidikanTerakhir,
        asal_instansi: form.asalInstansi,
        link_cv: "",
        esai_motivasi: form.esaiMotivasi,
        whatsapp_notifications_opt_in: whatsappNotificationsOptIn,
      };
      Object.entries(fields).forEach(([key, value]) => {
        payload.append(key, String(value));
      });
      payload.append("cv_file", cvFile);

      await axiosInstance.post("/api/formdata/create", payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setIsSubmitted(true);
    } catch (error) {
      console.error("Error submitting scholarship application:", error);
      setMessage(
        axios.isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message || "Gagal mengirim pendaftaran. Silakan coba lagi."
          : error instanceof Error
            ? error.message
            : "Gagal mengirim pendaftaran. Silakan coba lagi.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 p-2 backdrop-blur-[2px] sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="registration-modal-title"
        className="flex h-[94dvh] max-h-[950px] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#f5f8fe] shadow-2xl sm:h-[92vh]"
      >
        <header className="flex items-start justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:gap-4 sm:px-7 sm:py-4">
          <div>
            <p className="text-xs font-medium text-sky-700">
              {batchNumber === null ? "Batch aktif tidak tersedia" : `Batch ${batchNumber} · Pendaftaran Dibuka`}
            </p>
            <h2 id="registration-modal-title" className="mt-1 text-xl font-bold text-slate-950 sm:text-2xl">
              Formulir Pendaftaran Beasiswa
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Program yang dipilih: {programName}. Timestamp pendaftaran dicatat otomatis saat formulir dikirim.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Tutup formulir pendaftaran"
          >
            <X size={21} />
          </button>
        </header>

        {isSubmitted ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Check size={30} />
            </span>
            <h3 className="mt-5 text-2xl font-semibold text-slate-900">Pendaftaran berhasil</h3>
            <p className="mt-2 max-w-md text-sm text-slate-600">
              Pendaftaran {programName} berhasil disimpan dan akan masuk ke Dashboard serta Interview.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-lg bg-sky-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-800"
            >
              Selesai
            </button>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto p-2 sm:p-6">
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
              <section className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 xl:col-span-8">
                <nav aria-label="Tahapan formulir" className="grid grid-cols-1 gap-2 min-[430px]:grid-cols-3">
                  {steps.map((step, index) => (
                    <button
                      key={step.title}
                      type="button"
                      onClick={() => {
                        setActiveStep(index);
                        setMessage("");
                      }}
                      aria-current={activeStep === index ? "step" : undefined}
                      className={`flex items-center gap-2.5 rounded-lg border px-3 py-3 text-left transition ${
                        activeStep === index
                          ? "border-sky-600 bg-sky-50"
                          : "border-slate-200 bg-slate-50 hover:border-sky-300"
                      }`}
                    >
                      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                        activeStep === index ? "bg-sky-700 text-white" : "bg-white text-slate-500 ring-1 ring-slate-200"
                      }`}>
                        {index + 1}
                      </span>
                      <span>
                        <span className="block text-xs font-medium text-slate-900">{step.title}</span>
                        <span className="block text-[11px] text-slate-500">
                          {step.fields.length + (index === steps.length - 1 ? 1 : 0)} kolom
                        </span>
                      </span>
                    </button>
                  ))}
                </nav>

                <div className="my-5 border-t border-slate-100" />

                <form onSubmit={handleSubmit}>
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-slate-900">
                      {activeStep + 1}. {steps[activeStep].title}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {activeStep === 0
                        ? "Isi email aktif dan data diri yang dapat dihubungi."
                        : activeStep === 1
                          ? "Masukkan alamat KTP, domisili, dan pendidikan terakhir."
                            : "Ceritakan asal instansi, unggah CV PDF, dan tulis esai motivasi."}
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-x-4 gap-y-3.5 sm:grid-cols-2">
                    {steps[activeStep].fields.map((field) => (
                      <FieldInput
                        key={field.key}
                        field={field}
                        value={form[field.key]}
                        onChange={(value) => {
                          setForm((current) => ({ ...current, [field.key]: value }));
                          setMessage("");
                        }}
                      />
                    ))}
                    {activeStep === steps.length - 1 && (
                      <>
                        <label className="sm:col-span-2">
                          <span className="mb-1.5 block text-xs font-medium text-slate-800">
                            Curriculum Vitae (CV) · PDF, maksimal 10 MB
                          </span>
                          <input
                            type="file"
                            accept=".pdf,application/pdf"
                            required
                            disabled={isSubmitting}
                            onChange={(event) => {
                              const file = event.currentTarget.files?.[0] ?? null;
                              if (file && !file.name.toLowerCase().endsWith(".pdf")) {
                                setCvFile(null);
                                event.currentTarget.value = "";
                                setMessage("CV harus berupa file PDF.");
                                return;
                              }
                              if (file && file.size > maxCvSizeBytes) {
                                setCvFile(null);
                                event.currentTarget.value = "";
                                setMessage("Ukuran CV maksimal 10 MB.");
                                return;
                              }
                              setCvFile(file);
                              setMessage("");
                            }}
                            className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-sky-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-sky-700"
                          />
                          {cvFile && (
                            <span className="mt-1 block text-xs text-slate-500">
                              File dipilih: {cvFile.name}
                            </span>
                          )}
                        </label>
                        <label className="sm:col-span-2 flex items-start gap-2 rounded-lg bg-sky-50 p-3 text-sm text-slate-700">
                          <input
                            type="checkbox"
                            checked={whatsappNotificationsOptIn}
                            disabled={isSubmitting}
                            onChange={(event) =>
                              setWhatsappNotificationsOptIn(event.target.checked)
                            }
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-700 focus:ring-sky-500"
                          />
                          <span>
                            Saya setuju menerima informasi jadwal dan perubahan
                            status seleksi melalui WhatsApp. Persetujuan ini
                            opsional dan dapat diubah dari dashboard.
                          </span>
                        </label>
                      </>
                    )}
                  </div>
                  {message && (
                    <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                      {message}
                    </p>
                  )}
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    {activeStep > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveStep((current) => current - 1);
                          setMessage("");
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 sm:gap-2 sm:px-4"
                      >
                        <ArrowLeft size={16} />
                        Sebelumnya
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="submit"
                      disabled={isSubmitting || batchNumber === null}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-800 disabled:cursor-wait disabled:opacity-60 sm:gap-2 sm:px-4"
                    >
                      {activeStep === steps.length - 1
                        ? isSubmitting
                          ? "Menyimpan..."
                          : "Kirim Pendaftaran"
                        : "Selanjutnya"}
                      {activeStep === steps.length - 1 ? <Check size={16} /> : <ArrowRight size={16} />}
                    </button>
                  </div>
                </form>
              </section>

              <aside className="space-y-5 xl:col-span-4">
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-slate-900">Kelengkapan Data</h3>
                    <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-medium text-sky-800">
                      {filledCount} / {totalFields}
                    </span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-sky-700 transition-all" style={{ width: `${(filledCount / totalFields) * 100}%` }} />
                  </div>
                  <div className="mt-4 space-y-3 border-t border-slate-100 pt-3 text-sm">
                    <p className="flex justify-between gap-3">
                      <span className="text-slate-500">Peserta</span>
                      <span className="max-w-[65%] truncate text-right font-medium">{form.namaLengkap || "Belum diisi"}</span>
                    </p>
                    <p className="flex justify-between gap-3">
                      <span className="text-slate-500">Institusi</span>
                      <span className="max-w-[65%] truncate text-right font-medium">{form.institusiPendidikanTerakhir || "-"}</span>
                    </p>
                    <p className="flex justify-between gap-3">
                      <span className="text-slate-500">Program</span>
                      <span className="max-w-[65%] truncate text-right font-medium">{programName}</span>
                    </p>
                  </div>
                </section>
                <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="font-semibold text-slate-900">Data Pendaftaran</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Lengkapi seluruh bagian untuk mengirim pendaftaran ke program yang dipilih.
                    Data akan disimpan ke database pada Batch aktif.
                  </p>
                </section>
              </aside>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
