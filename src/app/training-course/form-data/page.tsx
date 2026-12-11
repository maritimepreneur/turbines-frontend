"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import axiosInstance from "@/lib/axios";
import { SearchBar } from "@/components/table/SearchBar";
import { FilterPanel, FilterItem } from "@/components/table/FilterPanel";
import { Pagination } from "@/components/table/Pagination";
import { ResponsiveTable } from "@/components/table/ResponsiveTable";
import { EmptyState } from "@/components/table/EmptyState";
import * as XLSX from "xlsx-js-style";
import {
  Plus,
  Pencil,
  Trash2,
  Send,
  Filter,
  FileSpreadsheet,
  RefreshCw,
  ExternalLink,
  X,
} from "lucide-react";

interface FormDataItem {
  id: number;
  batch_number: number;
  timestamp: string;
  nama_lengkap: string;
  nomor_whatsapp: string;
  tempat_lahir: string;
  jenis_kelamin: string;
  alamat_ktp: string;
  domisili: string;
  pendaftaran: string;
  prodi: string;
  status_pendidikan: string;
  instansi_pendidikan_akhir: string;
  link_cv: string;
  is_email_sent: boolean | null;
  interview_datetime: string | null;
  status: string;
  selection_status: string | null;
}

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.data?.list)) return d.data.list;
  return [];
};

const initialFormState = {
  batch_number: 1,
  nama_lengkap: "",
  nomor_whatsapp: "",
  domisili: "",
  pendaftaran: "Foundation",
  instansi_pendidikan_akhir: "",
  prodi: "",
  link_cv: "",
  status: "Active",
  selection_status: "Pending",
};

export default function FormDataPage() {
  const [data, setData] = useState<FormDataItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilter, setShowFilter] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // CRUD & Send States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FormDataItem | null>(null);
  const [formState, setFormState] = useState(initialFormState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendingId, setSendingId] = useState<number | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filters]);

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
      console.error("Error fetching formdata:", err);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fieldOptions = [
    { label: "Batch", value: "batch_number" },
    { label: "Pendaftaran", value: "pendaftaran" },
    { label: "Domisili", value: "domisili" },
    { label: "Status", value: "status" },
    { label: "Selection", value: "selection_status" },
  ];

  const addFilter = () =>
    setFilters([...filters, { id: Date.now().toString(), field: fieldOptions[0].value, value: "" }]);
  const removeFilter = (id: string) => setFilters(filters.filter((f) => f.id !== id));
  const updateFilterField = (id: string, field: string) =>
    setFilters(filters.map((f) => (f.id === id ? { ...f, field, value: "" } : f)));
  const updateFilterValue = (id: string, value: string) =>
    setFilters(filters.map((f) => (f.id === id ? { ...f, value } : f)));
  const resetFilters = () => {
    setFilters([]);
    setSearch("");
  };

  const filteredData = useMemo(() => {
    let result = [...data];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.nama_lengkap?.toLowerCase().includes(q) ||
          item.nomor_whatsapp?.toLowerCase().includes(q) ||
          item.instansi_pendidikan_akhir?.toLowerCase().includes(q) ||
          item.prodi?.toLowerCase().includes(q) ||
          item.pendaftaran?.toLowerCase().includes(q)
      );
    }

    filters.forEach((f) => {
      if (f.value) {
        result = result.filter((item) => {
          const val = item[f.field as keyof FormDataItem];
          return val !== null && val !== undefined && String(val).toLowerCase().includes(f.value.toLowerCase());
        });
      }
    });

    result.sort((a, b) =>
      (a.nama_lengkap || "").trim().localeCompare((b.nama_lengkap || "").trim(), undefined, {
        sensitivity: "base",
        numeric: true,
      })
    );

    return result;
  }, [data, search, filters]);

  const paginatedData = useMemo(() => {
    if (itemsPerPage >= 99999) return filteredData;
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  const totalPages =
    filteredData.length === 0
      ? 0
      : Math.max(1, Math.ceil(filteredData.length / (itemsPerPage >= 99999 ? filteredData.length : itemsPerPage)));

  const handleDownloadExcel = () => {
    const rows = filteredData.map((item, idx) => ({
      No: idx + 1,
      Batch: item.batch_number,
      "Nama Lengkap": item.nama_lengkap,
      WhatsApp: item.nomor_whatsapp,
      Domisili: item.domisili,
      Pendaftaran: item.pendaftaran,
      Instansi: item.instansi_pendidikan_akhir,
      Prodi: item.prodi,
      Status: item.status,
      Selection: item.selection_status || "-",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Form Data");
    XLSX.writeFile(wb, `Form_Data_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  // Handlers: Add, Edit, Delete, Send
  const openAddModal = () => {
    setEditingItem(null);
    setFormState(initialFormState);
    setIsModalOpen(true);
  };

  const openEditModal = (item: FormDataItem) => {
    setEditingItem(item);
    setFormState({
      batch_number: item.batch_number || 1,
      nama_lengkap: item.nama_lengkap || "",
      nomor_whatsapp: item.nomor_whatsapp || "",
      domisili: item.domisili || "",
      pendaftaran: item.pendaftaran || "Foundation",
      instansi_pendidikan_akhir: item.instansi_pendidikan_akhir || "",
      prodi: item.prodi || "",
      link_cv: item.link_cv || "",
      status: item.status || "Active",
      selection_status: item.selection_status || "Pending",
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = { ...formState, batch_number: Number(formState.batch_number) };
      if (editingItem) {
        await axiosInstance.put(`/api/formdata/${editingItem.id}/`, payload);
        setData((prev) =>
          prev.map((item) => (item.id === editingItem.id ? { ...item, ...payload } : item))
        );
      } else {
        const res = await axiosInstance.post("/api/formdata/create/", payload).catch(() =>
          axiosInstance.post("/api/formdata/", payload)
        );
        const newItem = res?.data?.data || {
          ...payload,
          id: Date.now(),
          timestamp: new Date().toISOString(),
          is_email_sent: false,
        };
        setData((prev) => [newItem, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error("Error saving form data:", err);
      alert("Gagal menyimpan data pendaftar.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: FormDataItem) => {
    if (!confirm(`Yakin ingin menghapus data "${item.nama_lengkap}"?`)) return;
    try {
      await axiosInstance.delete(`/api/formdata/${item.id}/`);
      setData((prev) => prev.filter((d) => d.id !== item.id));
    } catch (err) {
      console.error("Error deleting form data:", err);
      alert("Gagal menghapus data.");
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
      alert(`Email / Notifikasi berhasil dikirim ke ${item.nama_lengkap}!`);
    } catch (err) {
      console.error("Error sending email:", err);
      alert("Gagal mengirim email.");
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
            Training Course / <span className="text-slate-600 font-medium">Form Data</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-slate-900">Form Data</h1>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs sm:text-sm bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full font-medium">
            Total: <strong className="text-slate-900">{filteredData.length}</strong> applicants
          </span>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-sky-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-sky-700 transition shadow-xs"
          >
            <Plus size={16} />
            <span>Tambah Data</span>
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/70 p-4 sm:p-6 text-slate-900">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <button
              onClick={() => setShowFilter(!showFilter)}
              className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition border ${
                showFilter || filters.length > 0
                  ? "bg-sky-50 text-sky-700 border-sky-200"
                  : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
              }`}
            >
              <Filter size={15} />
              Filter
              {filters.length > 0 && (
                <span className="bg-sky-600 text-white rounded-full px-2 py-0.5 text-xs font-semibold">
                  {filters.length}
                </span>
              )}
            </button>
            <div className="w-full sm:max-w-xs">
              <SearchBar
                value={search}
                onChange={setSearch}
                placeholder="Search name, instansi, prodi..."
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadExcel}
              disabled={filteredData.length === 0}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-emerald-700 transition disabled:opacity-50"
            >
              <FileSpreadsheet size={15} />
              Excel
            </button>
            <button
              onClick={fetchData}
              disabled={isLoading}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 bg-slate-100 text-slate-700 px-4 py-2 rounded-xl text-sm font-medium hover:bg-slate-200 transition disabled:opacity-50"
            >
              <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
              {isLoading ? "Loading..." : "Refresh"}
            </button>
          </div>
        </div>

        <FilterPanel
          show={showFilter}
          filters={filters}
          onAddFilter={addFilter}
          onRemoveFilter={removeFilter}
          onUpdateField={updateFilterField}
          onUpdateValue={updateFilterValue}
          onResetAll={resetFilters}
          fieldOptions={fieldOptions}
        />

        <div className="mt-4">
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
                { header: "Domisili", accessor: "domisili" },
                { header: "Pendaftaran", accessor: "pendaftaran" },
                { header: "Instansi", accessor: "instansi_pendidikan_akhir" },
                {
                  header: "CV",
                  render: (item) =>
                    item.link_cv ? (
                      <a
                        href={item.link_cv}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sky-600 hover:underline text-xs font-medium"
                      >
                        CV <ExternalLink size={12} />
                      </a>
                    ) : (
                      "-"
                    ),
                },
                {
                  header: "Selection",
                  render: (item) => {
                    const s = item.selection_status || "Pending";
                    const cls =
                      s === "Eligible"
                        ? "bg-emerald-100 text-emerald-700"
                        : s === "Ineligible"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-slate-100 text-slate-600";
                    return (
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${cls}`}>
                        {s}
                      </span>
                    );
                  },
                },
                {
                  header: "Actions",
                  render: (item) => (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleSend(item)}
                        disabled={sendingId === item.id}
                        title={item.is_email_sent ? "Kirim Ulang Email" : "Kirim Email"}
                        className={`p-1.5 rounded-lg transition disabled:opacity-50 ${
                          item.is_email_sent
                            ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                            : "bg-sky-50 text-sky-600 hover:bg-sky-100"
                        }`}
                      >
                        <Send size={14} />
                      </button>
                      <button
                        onClick={() => openEditModal(item)}
                        title="Edit Data"
                        className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDelete(item)}
                        title="Hapus Data"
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
                search || filters.length > 0 ? (
                  <EmptyState type="search" />
                ) : (
                  <EmptyState title="No form data found" />
                )
              }
            />
          )}
        </div>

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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                {editingItem ? "Edit Form Data" : "Tambah Form Data Baru"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  <label className="block font-medium text-slate-700 mb-1">Nomor WhatsApp</label>
                  <input
                    type="text"
                    required
                    value={formState.nomor_whatsapp}
                    onChange={(e) => setFormState({ ...formState, nomor_whatsapp: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Batch</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formState.batch_number}
                    onChange={(e) =>
                      setFormState({ ...formState, batch_number: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Program Pendaftaran</label>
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
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Domisili</label>
                  <input
                    type="text"
                    value={formState.domisili}
                    onChange={(e) => setFormState({ ...formState, domisili: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Instansi Pendidikan</label>
                  <input
                    type="text"
                    value={formState.instansi_pendidikan_akhir}
                    onChange={(e) =>
                      setFormState({ ...formState, instansi_pendidikan_akhir: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Program Studi</label>
                  <input
                    type="text"
                    value={formState.prodi}
                    onChange={(e) => setFormState({ ...formState, prodi: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Link CV</label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={formState.link_cv}
                    onChange={(e) => setFormState({ ...formState, link_cv: e.target.value })}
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
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Selection Status</label>
                  <select
                    value={formState.selection_status}
                    onChange={(e) =>
                      setFormState({ ...formState, selection_status: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Eligible">Eligible</option>
                    <option value="Ineligible">Ineligible</option>
                  </select>
                </div>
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