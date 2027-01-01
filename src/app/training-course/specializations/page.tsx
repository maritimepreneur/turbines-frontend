"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { CheckCircle2, MessageCircle, Search, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import {
  deleteSpecializationPrice,
  saveSpecializationPrice,
} from "@/services/specializationService";
import {
  getSpecializationRegistrations,
  getSpecializations,
  markSpecializationPaid,
  registerSpecialization,
  type SpecializationProgram,
  type SpecializationRegistration,
} from "@/services/specializationService";

function formatRupiah(value: number | null) {
  if (value === null || value <= 0) return "Harga belum ditentukan";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

export default function SpecializationsPage() {
  const { user } = useAuth();
  const canVerify = ["ADMIN", "FINANCE"].includes(user?.role?.toUpperCase() || "");
  const [programs, setPrograms] = useState<SpecializationProgram[]>([]);
  const [registrations, setRegistrations] = useState<SpecializationRegistration[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<SpecializationProgram | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [registrationResult, setRegistrationResult] = useState<Awaited<
    ReturnType<typeof registerSpecialization>
  > | null>(null);
  const [priceDraft, setPriceDraft] = useState<Record<number, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const programRows = await getSpecializations();
      setPrograms(programRows);
      setError("");
    } catch (loadError) {
      setError(axios.isAxiosError<{ message?: string }>(loadError)
        ? `Gagal memuat specialization: ${loadError.response?.data?.message || loadError.message}`
        : "Gagal memuat specialization");
    } finally {
      setLoading(false);
    }

    if (canVerify) {
      try {
        setRegistrations(await getSpecializationRegistrations());
      } catch (registrationError) {
        setError(axios.isAxiosError<{ message?: string }>(registrationError)
          ? `Gagal memuat daftar pembayaran: ${registrationError.response?.data?.message || registrationError.message}`
          : "Gagal memuat daftar pembayaran");
      }
    }
  }, [canVerify]);

  useEffect(() => {
    void load();
  }, [load]);

  const submitRegistration = async (event: FormEvent) => {
    event.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      const result = await registerSpecialization({
        specialization_id: selected.id,
        name,
        email,
        phone,
      });
      setRegistrationResult(result);
      setNotice(`Pendaftaran tersimpan. Kode peserta: ${result.participant_code}`);
      setSelected(null);
    } catch (submitError) {
      setError(axios.isAxiosError<{ message?: string }>(submitError)
        ? submitError.response?.data?.message || "Pendaftaran gagal"
        : "Pendaftaran gagal");
    } finally {
      setSubmitting(false);
    }
  };

  const verifyPaid = async (registrationId: number) => {
    setSubmitting(true);
    setError("");
    try {
      await markSpecializationPaid(registrationId);
      setNotice("Status pembayaran berhasil diperbarui menjadi Paid.");
      await load();
    } catch (verifyError) {
      setError(axios.isAxiosError<{ message?: string }>(verifyError)
        ? verifyError.response?.data?.message || "Verifikasi gagal"
        : "Verifikasi gagal");
    } finally {
      setSubmitting(false);
    }
  };

  const savePrice = async (program: SpecializationProgram) => {
    const rawPrice = priceDraft[program.id];
    const price = Number(rawPrice);
    if (!rawPrice?.trim() || !Number.isFinite(price) || price <= 0) {
      setError("Harga harus berupa angka lebih dari 0.");
      return;
    }
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await saveSpecializationPrice(program.id, price);
      setPriceDraft((current) => {
        const next = { ...current };
        delete next[program.id];
        return next;
      });
      setNotice(`Harga ${program.name} berhasil diperbarui.`);
      await load();
    } catch (saveError) {
      setError(axios.isAxiosError<{ message?: string }>(saveError)
        ? saveError.response?.data?.message || "Gagal menyimpan harga"
        : "Gagal menyimpan harga");
    } finally {
      setSubmitting(false);
    }
  };

  const removePrice = async (program: SpecializationProgram) => {
    if (!window.confirm(`Hapus harga untuk ${program.name}? Program tidak dapat didaftarkan sampai harga diatur kembali.`)) {
      return;
    }
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await deleteSpecializationPrice(program.id);
      setPriceDraft((current) => {
        const next = { ...current };
        delete next[program.id];
        return next;
      });
      setNotice(`Harga ${program.name} berhasil dihapus.`);
      await load();
    } catch (deleteError) {
      setError(axios.isAxiosError<{ message?: string }>(deleteError)
        ? deleteError.response?.data?.message || "Gagal menghapus harga"
        : "Gagal menghapus harga");
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = programs.filter((program) =>
    `${program.name} ${program.acronym_title || ""}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="min-w-0 w-full">
      <div className="mb-5">
        <p className="text-sm text-slate-500">Training Course / <span className="text-slate-700">Specialization</span></p>
        <h1 className="mt-1 text-xl font-semibold text-slate-900 sm:text-2xl">Specialization Blue Economy</h1>
        <p className="mt-1 text-sm leading-5 text-slate-500">Program reguler berbayar. Terpisah dari jalur beasiswa Foundation.</p>
      </div>

      {error && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="mb-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}
      {registrationResult && (
        <section className="mb-5 rounded-xl border border-sky-200 bg-sky-50 p-5">
          <h2 className="font-semibold text-sky-950">Menunggu Pembayaran</h2>
          <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-slate-500">Kode Pendaftaran</dt><dd className="font-semibold">{registrationResult.participant_code}</dd></div>
            <div><dt className="text-slate-500">Spesialisasi</dt><dd className="font-semibold">{registrationResult.specialization.name}</dd></div>
            <div><dt className="text-slate-500">Nominal</dt><dd className="font-semibold">{formatRupiah(registrationResult.price)}</dd></div>
            <div><dt className="text-slate-500">Batas Pembayaran</dt><dd className="font-semibold">{registrationResult.due_date}</dd></div>
          </dl>
          <p className="mt-3 text-sm text-slate-600">
            Nomor rekening resmi: {process.env.NEXT_PUBLIC_COMPANY_BANK_ACCOUNT || "Hubungi Admin melalui WhatsApp"}
          </p>
          <a
            href={`https://wa.me/${process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || ""}?text=${encodeURIComponent(`Nama: ${name}\nKode Pendaftaran: ${registrationResult.participant_code}\nSpesialisasi: ${registrationResult.specialization.name}`)}`}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-center text-sm font-semibold text-white sm:w-auto"
          >
            <MessageCircle size={17} />
            Konfirmasi & Kirim Bukti Transfer via WhatsApp Admin
          </a>
          <button type="button" onClick={() => setRegistrationResult(null)} className="mt-2 inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 sm:ml-2 sm:mt-4 sm:w-auto">Tutup</button>
        </section>
      )}

      <div className="mb-4 max-w-md">
        <label htmlFor="specialization-search" className="mb-1.5 block text-sm font-medium text-slate-700">
          Cari Specialization
        </label>
        <div className="flex h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 focus-within:border-sky-500 focus-within:ring-2 focus-within:ring-sky-100">
          <Search size={17} className="shrink-0 text-slate-500" />
          <input
            id="specialization-search"
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Ketik nama atau gelar specialization"
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian"
              className="rounded p-1 text-slate-500 hover:bg-slate-100"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="py-10 text-center text-sm text-slate-500">Memuat specialization...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.length === 0 ? (
            <p className="col-span-full rounded-lg border border-slate-200 bg-white py-10 text-center text-sm text-slate-500">
              Tidak ada specialization yang cocok dengan pencarian{search ? ` "${search}"` : ""}.
            </p>
          ) : filtered.map((program) => (
            <article key={program.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold text-sky-700">{program.acronym_title || "CBEc."}</p>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">{program.name}</h2>
              <p className="mt-2 min-h-12 text-sm text-slate-500">{program.description}</p>
              <p className="mt-4 text-lg font-bold text-slate-900">{formatRupiah(program.price)}</p>
              {canVerify && (
                <label className="mt-3 block text-xs font-medium text-slate-600">
                  Harga pendaftaran
                  <div className="mt-1 flex gap-2">
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={priceDraft[program.id] ?? (program.price ?? "")}
                      onChange={(event) =>
                        setPriceDraft((current) => ({
                          ...current,
                          [program.id]: event.target.value,
                        }))
                      }
                      className="min-w-0 w-full rounded-lg border border-slate-200 px-3 py-2 text-base sm:flex-1 sm:text-sm"
                    />
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void savePrice(program)}
                      className="inline-flex min-h-10 items-center justify-center rounded-lg border border-sky-200 px-3 py-2 text-xs font-semibold text-sky-700"
                    >
                      {program.price ? "Perbarui" : "Tetapkan"}
                    </button>
                    {program.price !== null && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void removePrice(program)}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </label>
              )}
              <button
                type="button"
                onClick={() => setSelected(program)}
                disabled={!program.price || program.price <= 0}
                className="mt-4 w-full rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {!program.price || program.price <= 0 ? "Belum Dapat Didaftar" : "Daftar Sekarang"}
              </button>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-950/40 p-3 sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
          role="presentation"
        >
          <form
            onSubmit={submitRegistration}
            role="dialog"
            aria-modal="true"
            aria-labelledby="specialization-registration-title"
            className="relative my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-xl bg-white p-4 shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:p-5"
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Tutup form pendaftaran"
              className="absolute right-3 top-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={20} />
            </button>
            <h2 id="specialization-registration-title" className="break-words pr-10 text-lg font-semibold text-slate-900">Daftar {selected.name}</h2>
            <p className="mt-1 pr-10 text-sm text-slate-500">{selected.acronym_title}</p>
            <div className="mt-4 space-y-3">
              <label className="block text-sm text-slate-700">
                Nama
                <input value={name} onChange={(event) => setName(event.target.value)} required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-base sm:text-sm" />
              </label>
              <label className="block text-sm text-slate-700">
                Email
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-base sm:text-sm" />
              </label>
              <label className="block text-sm text-slate-700">
                Nomor Handphone
                <input value={phone} onChange={(event) => setPhone(event.target.value)} required className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-base sm:text-sm" />
              </label>
            </div>
            <div className="mt-5 grid grid-cols-1 gap-2 sm:flex sm:justify-end">
              <button type="button" onClick={() => setSelected(null)} className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 sm:w-auto">Batal</button>
              <button type="submit" disabled={submitting} className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-50 sm:w-auto">
                {submitting ? "Menyimpan..." : "Daftar Sekarang"}
              </button>
            </div>
          </form>
        </div>
      )}

      {canVerify && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Verifikasi Pembayaran</h2>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {registrations.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">Belum ada pendaftaran specialization.</p>
            ) : registrations.map((registration) => (
              <article key={registration.id} className="flex flex-col gap-3 border-b border-slate-100 p-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{registration.participant_code} • {registration.specialization?.name}</p>
                  <p className="text-sm text-slate-500">{registration.payments.participant_name || "-"} • {registration.payments.participant_email || "-"}</p>
                </div>
                {registration.payment_status === "Paid" ? (
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700"><CheckCircle2 size={16} /> Paid</span>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void verifyPaid(registration.id)}
                    className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white"
                  >
                    Verifikasi Lunas
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
