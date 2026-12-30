"use client";

import { useState } from "react";
import {
  Award,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  LogIn,
  Users,
} from "lucide-react";
import ScholarshipRegistrationModal from "@/components/training-course/ScholarshipRegistrationModal";

const OFFICIAL_REFERENCE_URL = "https://maritimmuda.id/beasiswa-cbec19";
const OFFICIAL_FORM_URL =
  "https://docs.google.com/forms/d/1fSnLGvWv33ocqzV8aOe-1eSkWee9p4QFENX8EvPBHfs/viewform?edit_requested=true";

const scholarships = [
  {
    name: "Fully Funded",
    recipients: 15,
    fee: "GRATIS",
    icon: Award,
    accent: "emerald",
  },
  {
    name: "Partial Funded A",
    recipients: 10,
    fee: "Rp 1.299.900",
    icon: GraduationCap,
    accent: "sky",
  },
  {
    name: "Partial Funded B",
    recipients: 5,
    fee: "Rp 1.799.900",
    icon: Award,
    accent: "indigo",
  },
] as const;

const scholarshipCardStyles = {
  emerald: {
    icon: "bg-emerald-100 text-emerald-800",
    border: "border-emerald-200 hover:border-emerald-300",
    button: "bg-emerald-700 hover:bg-emerald-800",
  },
  sky: {
    icon: "bg-sky-100 text-sky-800",
    border: "border-sky-200 hover:border-sky-300",
    button: "bg-sky-700 hover:bg-sky-800",
  },
  indigo: {
    icon: "bg-indigo-100 text-indigo-800",
    border: "border-indigo-200 hover:border-indigo-300",
    button: "bg-indigo-700 hover:bg-indigo-800",
  },
} as const;

const BENEFITS = [
  "Pelatihan International Blue Economist Certification Training Course - Foundation Level bersertifikat senilai USD 199, online pada 29 Desember 2026 di Indonesia Blue Economy Center, Jakarta.",
  "Ujian sertifikasi internasional sebagai Certified Blue Economist (CBEc) - Foundation Level oleh The Blue Economist International Association secara hibrid, senilai USD 200.",
  "Keanggotaan The Blue Economist International Association senilai USD 70–100 untuk tahun pertama, mulai 1 Februari 2027.",
  "Studi lapangan ekonomi biru di Jakarta selama 2 hari 1 malam pada Januari 2027, meliputi kawasan ekowisata mangrove, destinasi wisata bahari, instansi pemerintah, industri perikanan, pelabuhan, laboratorium pengujian dan sertifikasi produk kelautan dan perikanan, serta organisasi terkait ekonomi biru.",
];

const ELIGIBILITY = [
  "WNI berusia 18–40 tahun.",
  "Membuat e-KTA Maritim Muda Nusantara secara gratis (diprioritaskan).",
  "Repost dan mention 3 teman pada unggahan beasiswa Batch 19 di Instagram @maritimmuda.id.",
  "Mengisi formulir pendaftaran dan mengikuti seluruh rangkaian seleksi beasiswa.",
];

const SELECTION_TIMELINE = [
  { label: "Pendaftaran Beasiswa", date: "8–14 Desember 2026" },
  { label: "Seleksi Berkas dan Esai", date: "13–16 Desember 2026" },
  { label: "Pengumuman Lolos Wawancara", date: "17 Desember 2026" },
  { label: "Wawancara", date: "19–21 Desember 2026" },
  { label: "Pengumuman Penerima Beasiswa", date: "22 Desember 2026" },
];

const TRAINING_TIMELINE = [
  { label: "Pendaftaran Pelatihan Batch 19", date: "22–28 Desember 2026" },
  { label: "CBEc Training Course - Foundation Level", date: "29 Desember 2026" },
  { label: "CBEc Certification Exam - Foundation Level", date: "30 Desember 2026–10 Januari 2027" },
  { label: "Studi Lapangan", date: "19–20 Januari 2027" },
  { label: "Penerbitan Sertifikat Pelatihan & Kompetensi CBEc - Foundation Level", date: "21 Januari 2027" },
  { label: "CBEc Training Course & Exam - Specialization Level", date: "22–31 Januari 2027" },
  { label: "Penerbitan Sertifikat Pelatihan & Kompetensi CBEc - Specialization Level", date: "5 Februari 2027" },
];

const FOUNDATION_MODULES = [
  "Integrated Blue Economy and Ocean Governance",
  "Blue Industry and ESG Alignment",
  "Blue Ecosystem and Resources Valuation",
];

type TimelineEntry = { label: string; date: string };

export default function ScholarshipsPage() {
  const [selectedScholarship, setSelectedScholarship] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-[#f5f8fe] text-slate-900">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="max-w-3xl">
          <p className="text-sm text-slate-500">
            Training Course / <span className="font-medium text-slate-700">Beasiswa</span>
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            Beasiswa International Blue Economist Certification Training Course
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Maritim Muda Nusantara menyediakan beasiswa bagi 30 anak muda Indonesia untuk mengikuti
            program Batch 19 yang diselenggarakan MaritimX Academy bersama Maritim Muda Nusantara
            dan Indonesia Blue Economy Center, disponsori The Blue Economist International Association.
          </p>
        </div>
        <span className="w-fit shrink-0 rounded-full bg-sky-100 px-3 py-2 text-xs font-semibold text-sky-800">
          Batch 19 · 30 Penerima
        </span>
      </header>

      <main className="space-y-8">
        <section aria-labelledby="scholarship-categories-title">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="scholarship-categories-title" className="text-lg font-semibold text-slate-950">
                Kategori Beasiswa
              </h2>
              <p className="text-xs text-slate-500">
                Biaya pendaftaran pelatihan dan sertifikasi (all-in).
              </p>
            </div>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
              3 Kategori · 30 Penerima
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {scholarships.map((scholarship) => {
              const Icon = scholarship.icon;
              const style = scholarshipCardStyles[scholarship.accent];
              return (
                <article
                  key={scholarship.name}
                  className={`flex flex-col rounded-xl border bg-white p-5 shadow-sm transition hover:shadow-md ${style.border}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-lg ${style.icon}`}>
                      <Icon size={20} />
                    </span>
                    <div>
                      <h3 className="text-base font-semibold text-slate-950">{scholarship.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <Users size={13} />
                        {scholarship.recipients} penerima
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <p className="text-[11px] text-slate-500">Biaya (All-in)</p>
                    <p className="mt-1 text-lg font-bold text-slate-900">{scholarship.fee}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedScholarship(scholarship.name)}
                    className={`mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white transition focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 ${style.button}`}
                  >
                    <LogIn size={16} />
                    Daftar {scholarship.name}
                  </button>
                </article>
              );
            })}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">Paket &amp; Fasilitas</h2>
            <ul className="mt-3 space-y-2.5">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2 text-sm leading-5 text-slate-700">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-600" />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-950">Persyaratan Penerima</h2>
            <ul className="mt-3 space-y-2.5">
              {ELIGIBILITY.map((requirement) => (
                <li key={requirement} className="flex items-start gap-2 text-sm leading-5 text-slate-700">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-sky-700" />
                  <span>{requirement}</span>
                </li>
              ))}
            </ul>
          </article>
        </section>

        <section aria-labelledby="important-dates-title">
          <h2 id="important-dates-title" className="mb-3 text-lg font-semibold text-slate-950">
            Jadwal Penting
          </h2>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {[
              { title: "Seleksi Beasiswa", items: SELECTION_TIMELINE },
              { title: "Pelatihan & Sertifikasi", items: TRAINING_TIMELINE },
            ].map((timeline) => (
              <article key={timeline.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <CalendarDays size={16} className="text-sky-700" />
                  {timeline.title}
                </h3>
                <dl className="mt-3 space-y-2">
                  {timeline.items.map((item: TimelineEntry) => (
                    <div key={item.label} className="flex justify-between gap-3 border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                      <dt className="text-xs text-slate-600">{item.label}</dt>
                      <dd className="shrink-0 text-right text-xs font-medium text-slate-900">{item.date}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section aria-labelledby="modules-title">
          <h2 id="modules-title" className="mb-3 text-lg font-semibold text-slate-950">
            Modul Pelatihan Foundation Level
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {FOUNDATION_MODULES.map((module, index) => (
              <article key={module} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-semibold text-sky-700">Modul {index + 1}</p>
                <p className="mt-1 text-sm font-medium leading-5 text-slate-800">{module}</p>
              </article>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap gap-4">
          <a
            href={OFFICIAL_FORM_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:underline"
          >
            Buka formulir pendaftaran
            <ExternalLink size={14} />
          </a>
          <a
            href={OFFICIAL_REFERENCE_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-700 hover:underline"
          >
            Lihat informasi resmi beasiswa Batch 19
            <ExternalLink size={14} />
          </a>
        </div>
      </main>

      {selectedScholarship && (
        <ScholarshipRegistrationModal
          programName={selectedScholarship}
          batchNumber={19}
          onClose={() => setSelectedScholarship(null)}
        />
      )}
    </div>
  );
}
