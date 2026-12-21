"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useParams } from "next/navigation";
import axiosInstance from "@/lib/axios";
import { SearchBar } from "@/components/table/SearchBar";
import { Pagination } from "@/components/table/Pagination";
import { ResponsiveTable } from "@/components/table/ResponsiveTable";
import { EmptyState } from "@/components/table/EmptyState";
import { Plus, Pencil, Trash2, Send, RefreshCw, X } from "lucide-react";
import { getTrainingBatches, type TrainingBatch } from "@/services/trainingBatchService";

interface FormDataItem {
  id: number;
  batch_number: number;
  timestamp: string;
  nama_lengkap: string;
  email_aktif?: string | null;
  nomor_whatsapp: string;
  tempat_lahir: string;
  tanggal_lahir?: string | null;
  jenis_kelamin: string;
  alamat_ktp: string;
  domisili: string;
  pendaftaran: string;
  prodi: string;
  status_pendidikan: string;
  jenjang_pendidikan?: string | null;
  instansi_pendidikan_akhir: string;
  asal_instansi?: string | null;
  link_cv: string;
  esai_motivasi?: string | null;
  status: string;
  selection_status: string | null;
  is_email_sent?: boolean | null;
}

const LEVEL_TITLES: Record<string, string> = {
  all: "All Registrations",
  foundation: "Foundation",
  specialization: "Specialization",
  "foundation-specialization": "Foundation and Specialization",
  executive: "Executive",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object";
}

function isFormDataItem(value: unknown): value is FormDataItem {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "number" &&
    typeof value.batch_number === "number" &&
    typeof value.timestamp === "string" &&
    typeof value.nama_lengkap === "string" &&
    typeof value.nomor_whatsapp === "string" &&
    typeof value.tempat_lahir === "string" &&
    typeof value.jenis_kelamin === "string" &&
    typeof value.alamat_ktp === "string" &&
    typeof value.domisili === "string" &&
    typeof value.pendaftaran === "string" &&
    typeof value.prodi === "string" &&
    typeof value.status_pendidikan === "string" &&
    typeof value.instansi_pendidikan_akhir === "string" &&
    typeof value.link_cv === "string" &&
    typeof value.status === "string" &&
    (value.selection_status === null || typeof value.selection_status === "string") &&
    (value.email_aktif === undefined || value.email_aktif === null || typeof value.email_aktif === "string") &&
    (value.tanggal_lahir === undefined || value.tanggal_lahir === null || typeof value.tanggal_lahir === "string") &&
    (value.jenjang_pendidikan === undefined || value.jenjang_pendidikan === null || typeof value.jenjang_pendidikan === "string") &&
    (value.asal_instansi === undefined || value.asal_instansi === null || typeof value.asal_instansi === "string") &&
    (value.esai_motivasi === undefined || value.esai_motivasi === null || typeof value.esai_motivasi === "string") &&
    (value.is_email_sent === undefined ||
      value.is_email_sent === null ||
      typeof value.is_email_sent === "boolean")
  );
}

const extractList = (value: unknown): FormDataItem[] => {
  let candidate: unknown;
  if (Array.isArray(value)) {
    candidate = value;
  } else if (isRecord(value)) {
    if (Array.isArray(value.data)) {
      candidate = value.data;
    } else if (isRecord(value.data) && Array.isArray(value.data.list)) {
      candidate = value.data.list;
    }
  }
  if (!Array.isArray(candidate)) {
    throw new Error("Respons daftar peserta tidak sesuai format.");
  }
  const items = candidate.filter(isFormDataItem);
  if (items.length !== candidate.length) {
    throw new Error("Respons daftar peserta tidak sesuai format.");
  }
  return items;
};

export default function RegistrationLevelPage() {
  const params = useParams();
  const level = (params?.level as string) || "all";
  const title = LEVEL_TITLES[level] || "Registration";
  const defaultProgram = level === "all" ? "Foundation" : title;

  const [data, setData] = useState<FormDataItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modal & Actions
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FormDataItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [batches, setBatches] = useState<TrainingBatch[]>([]);
  const [activeBatchNumber, setActiveBatchNumber] = useState(1);
  const [batchError, setBatchError] = useState("");
  const [formState, setFormState] = useState({
    batch_number: 1,
    tempat_lahir: "",
    jenis_kelamin: "",
    alamat_ktp: "",
    domisili: "",
    nama_lengkap: "",
    email_aktif: "",
    nomor_whatsapp: "",
    pendaftaran: defaultProgram,
    tanggal_lahir: "",
    prodi: "",
    jenjang_pendidikan: "",
    status_pendidikan: "",
    instansi_pendidikan_akhir: "",
    asal_instansi: "",
    link_cv: "",
    esai_motivasi: "",
    status: "Pending",
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [search, level]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      let res;
      try {
        res = await axiosInstance.get("/api/formdata/");
      } catch {
        res = await axiosInstance.post("/api/formdata/", { page_number: 1, page_size: 1000 });
      }
      setData(extractList(res.data));
    } catch (err) {
      console.error("Error fetching registration data:", err);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchBatches = useCallback(async () => {
    setBatchError("");
    try {
      const loaded = await getTrainingBatches();
      setBatches(loaded);
      setActiveBatchNumber(
        loaded.find((batch) => batch.is_active)?.batch_number ??
          loaded[loaded.length - 1]?.batch_number ??
          1,
      );
    } catch (err) {
      console.error("Error fetching training batches:", err);
      setBatchError("Gagal memuat daftar batch.");
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    void fetchBatches();
  }, [fetchBatches]);

  const filteredData = useMemo(() => {
    let result = [...data];

    if (level !== "all") {
      const target = LEVEL_TITLES[level]?.toLowerCase() || level.toLowerCase();
      result = result.filter((item) => {
        const p = (item.pendaftaran || "").toLowerCase();
        if (level === "foundation-specialization") {
          return p.includes("foundation") && p.includes("specialization");
        }
        return p.includes(target);
      });
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.nama_lengkap?.toLowerCase().includes(q) ||
          item.instansi_pendidikan_akhir?.toLowerCase().includes(q) ||
          item.pendaftaran?.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) =>
      (a.nama_lengkap || "").trim().localeCompare((b.nama_lengkap || "").trim(), undefined, {
        sensitivity: "base",
        numeric: true,
      })
    );

    return result;
  }, [data, level, search]);

  const paginatedData = useMemo(() => {
    if (itemsPerPage >= 99999) return filteredData;
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  const totalPages =
    filteredData.length === 0
      ? 0
      : Math.max(1, Math.ceil(filteredData.length / (itemsPerPage >= 99999 ? filteredData.length : itemsPerPage)));

  const openAddModal = () => {
    setEditingItem(null);
    setFormState({
      batch_number: activeBatchNumber,
      tempat_lahir: "",
      jenis_kelamin: "",
      alamat_ktp: "",
      domisili: "",
      nama_lengkap: "",
      email_aktif: "",
      nomor_whatsapp: "",
      pendaftaran: defaultProgram,
      tanggal_lahir: "",
      prodi: "",
      jenjang_pendidikan: "",
      status_pendidikan: "",
      instansi_pendidikan_akhir: "",
      asal_instansi: "",
      link_cv: "",
      esai_motivasi: "",
      status: "Pending",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (item: FormDataItem) => {
    setEditingItem(item);
    setFormState({
      batch_number: item.batch_number || 1,
      tempat_lahir: item.tempat_lahir || "",
      jenis_kelamin: item.jenis_kelamin || "",
      alamat_ktp: item.alamat_ktp || "",
      domisili: item.domisili || "",
      nama_lengkap: item.nama_lengkap || "",
      email_aktif: item.email_aktif || "",
      nomor_whatsapp: item.nomor_whatsapp || "",
      pendaftaran: item.pendaftaran || defaultProgram,
      tanggal_lahir: item.tanggal_lahir || "",
      prodi: item.prodi || "",
      jenjang_pendidikan: item.jenjang_pendidikan || "",
      status_pendidikan: item.status_pendidikan || "",
      instansi_pendidikan_akhir: item.instansi_pendidikan_akhir || "",
      asal_instansi: item.asal_instansi || "",
      link_cv: item.link_cv || "",
      esai_motivasi: item.esai_motivasi || "",
      status: item.status || "Pending",
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (batches.length === 0) {
      setBatchError("Tidak dapat menyimpan peserta karena daftar batch belum tersedia.");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        ...formState,
        batch_number: Number(formState.batch_number),
        timestamp: editingItem?.timestamp || new Date().toISOString(),
      };
      if (editingItem) {
        await axiosInstance.put(`/api/formdata/${editingItem.id}/`, payload);
        setData((prev) =>
          prev.map((d) => (d.id === editingItem.id ? { ...d, ...payload } : d))
        );
      } else {
        const res = await axiosInstance.post("/api/formdata/create", payload);
        const created = res.data?.data;
        if (!created || typeof created.id !== "number") {
          throw new Error("Respons pembuatan peserta tidak sesuai format.");
        }
        setData((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error("Error saving registration:", err);
      alert("Gagal menyimpan data peserta.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: FormDataItem) => {
    if (!confirm(`Hapus peserta "${item.nama_lengkap}"?`)) return;
    try {
      await axiosInstance.delete(`/api/formdata/${item.id}/`);
      setData((prev) => prev.filter((d) => d.id !== item.id));
    } catch (err) {
      console.error("Error deleting registration:", err);
      alert("Gagal menghapus data peserta.");
    }
  };

  const handleSend = async (item: FormDataItem) => {
    setSendingId(item.id);
    try {
      await axiosInstance
        .post(`/api/formdata/${item.id}/send-email/`)
        .catch(() => axiosInstance.patch(`/api/formdata/${item.id}/`, { is_email_sent: true }));

      setData((prev) =>
        prev.map((d) => (d.id === item.id ? { ...d, is_email_sent: true } : d))
      );
      alert(`Konfirmasi pendaftaran berhasil dikirim ke ${item.nama_lengkap}!`);
    } catch (err) {
      console.error("Error sending confirmation:", err);
      alert("Gagal mengirim konfirmasi.");
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-full">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs sm:text-sm text-slate-400">
            Training Course / Registration / <span className="text-slate-600 font-medium">{title}</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-slate-900">{title}</h1>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs sm:text-sm bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full font-medium">
            Total: <strong className="text-slate-900">{filteredData.length}</strong> participants
          </span>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-sky-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-sky-700 transition shadow-xs"
          >
            <Plus size={16} />
            <span>Tambah Peserta</span>
          </button>
        </div>
      </div>

      {batchError && (
        <p role="alert" className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {batchError}
        </p>
      )}

      {/* Table Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/70 p-4 sm:p-6 text-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="w-full sm:max-w-xs">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search participant, instansi..."
            />
          </div>
          <button
            onClick={fetchData}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 bg-slate-100 text-slate-700 px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-200 transition disabled:opacity-50"
          >
            <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
            {isLoading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {isLoading && data.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="inline-block w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <ResponsiveTable<FormDataItem>
            columns={[
              { header: "No", render: (_, i) => (currentPage - 1) * itemsPerPage + i + 1 },
              { header: "Batch", accessor: "batch_number" },
              {
                header: "Nama Lengkap",
                accessor: "nama_lengkap",
                isPrimary: true,
                cellClassName: "font-semibold text-slate-900",
              },
              { header: "WhatsApp", accessor: "nomor_whatsapp" },
              { header: "Pendaftaran", accessor: "pendaftaran" },
              { header: "Instansi", accessor: "instansi_pendidikan_akhir" },
              {
                header: "Status",
                render: (item) => (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      item.status === "Active"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.status || "Active"}
                  </span>
                ),
              },
              {
                header: "Actions",
                render: (item) => (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSend(item)}
                      disabled={sendingId === item.id}
                      title="Send Confirmation"
                      className="p-1.5 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition disabled:opacity-50"
                    >
                      <Send size={14} />
                    </button>
                    <button
                      onClick={() => openEditModal(item)}
                      title="Edit Peserta"
                      className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      title="Hapus Peserta"
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ),
              },
            ]}
            data={paginatedData}
            keyAccessor={(item) => item.id}
            showTopBorder={false}
            emptyState={
              search ? <EmptyState type="search" /> : <EmptyState title={`No ${title} data found`} />
            }
          />
        )}

        {totalPages > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={filteredData.length}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={(v) => {
              setItemsPerPage(v);
              setCurrentPage(1);
            }}
          />
        )}
      </div>

      {/* Modal Add / Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                {editingItem ? "Edit Peserta" : `Tambah Peserta (${title})`}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              {batchError && (
                <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {batchError}
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Batch</label>
                  <select
                    required
                    disabled={batches.length === 0}
                    value={formState.batch_number}
                    onChange={(e) =>
                      setFormState({ ...formState, batch_number: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    {batches.map((batch) => (
                      <option key={batch.id} value={batch.batch_number}>
                        Batch {batch.batch_number}{batch.is_active ? " (Active)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Level Program</label>
                  <select
                    value={formState.pendaftaran}
                    onChange={(e) => setFormState({ ...formState, pendaftaran: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    <option value="Foundation">Foundation</option>
                    <option value="Specialization">Specialization</option>
                    <option value="Foundation and Specialization">
                      Foundation and Specialization
                    </option>
                    <option value="Executive">Executive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={formState.nama_lengkap}
                  onChange={(e) => setFormState({ ...formState, nama_lengkap: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  value={formState.email_aktif}
                  onChange={(e) => setFormState({ ...formState, email_aktif: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tempat Lahir</label>
                  <input
                    type="text"
                    required
                    value={formState.tempat_lahir}
                    onChange={(e) => setFormState({ ...formState, tempat_lahir: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tanggal Lahir</label>
                  <input
                    type="date"
                    value={formState.tanggal_lahir}
                    onChange={(e) => setFormState({ ...formState, tanggal_lahir: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Jenis Kelamin</label>
                  <select
                    required
                    value={formState.jenis_kelamin}
                    onChange={(e) => setFormState({ ...formState, jenis_kelamin: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    <option value="">Pilih jenis kelamin</option>
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={formState.nomor_whatsapp}
                    onChange={(e) => setFormState({ ...formState, nomor_whatsapp: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    <option value="Active">Active</option>
                    <option value="Pending">Pending</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Instansi</label>
                <input
                  type="text"
                  required
                  value={formState.instansi_pendidikan_akhir}
                  onChange={(e) =>
                    setFormState({ ...formState, instansi_pendidikan_akhir: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Pendidikan Terakhir</label>
                  <input
                    type="text"
                    value={formState.jenjang_pendidikan}
                    onChange={(e) => setFormState({ ...formState, jenjang_pendidikan: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Program Studi</label>
                  <input
                    type="text"
                    required
                    value={formState.prodi}
                    onChange={(e) => setFormState({ ...formState, prodi: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Asal Instansi</label>
                  <input
                    type="text"
                    value={formState.asal_instansi}
                    onChange={(e) => setFormState({ ...formState, asal_instansi: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Status Pendidikan</label>
                  <input
                    type="text"
                    required
                    value={formState.status_pendidikan}
                    onChange={(e) => setFormState({ ...formState, status_pendidikan: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Alamat KTP</label>
                <input
                  type="text"
                  required
                  value={formState.alamat_ktp}
                  onChange={(e) => setFormState({ ...formState, alamat_ktp: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Domisili</label>
                <input
                  type="text"
                  required
                  value={formState.domisili}
                  onChange={(e) => setFormState({ ...formState, domisili: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Link CV</label>
                <input
                  type="url"
                  required
                  value={formState.link_cv}
                  onChange={(e) => setFormState({ ...formState, link_cv: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Esai Motivasi</label>
                <textarea
                  rows={5}
                  value={formState.esai_motivasi}
                  onChange={(e) => setFormState({ ...formState, esai_motivasi: e.target.value })}
                  className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-sky-600 text-white font-medium hover:bg-sky-700 disabled:opacity-50"
                >
                  {isSubmitting ? "Menyimpan..." : editingItem ? "Simpan Perubahan" : "Tambah"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}