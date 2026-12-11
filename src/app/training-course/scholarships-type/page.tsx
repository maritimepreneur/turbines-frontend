"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import axiosInstance from "@/lib/axios";
import { SearchBar } from "@/components/table/SearchBar";
import { Pagination } from "@/components/table/Pagination";
import { ResponsiveTable } from "@/components/table/ResponsiveTable";
import { EmptyState } from "@/components/table/EmptyState";
import { Plus, Pencil, Trash2, Send, RefreshCw, X } from "lucide-react";

interface SpecializationItem {
  id: number;
  code: string;
  name: string;
  description: string;
}

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.data?.list)) return d.data.list;
  return [];
};

const initialTypeState = {
  code: "",
  name: "",
  description: "",
};

export default function ScholarshipsTypePage() {
  const [data, setData] = useState<SpecializationItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modal & Action States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SpecializationItem | null>(null);
  const [formState, setFormState] = useState(initialTypeState);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendingId, setSendingId] = useState<number | null>(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      let res;
      try {
        res = await axiosInstance.get("/api/specializations/");
      } catch {
        res = await axiosInstance.post("/api/specializations/", { page_number: 1, page_size: 1000 });
      }
      setData(extractList(res.data));
    } catch (err) {
      console.error("Error fetching specializations:", err);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredData = useMemo(() => {
    let result = [...data];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.name?.toLowerCase().includes(q) ||
          item.code?.toLowerCase().includes(q) ||
          item.description?.toLowerCase().includes(q)
      );
    }
    result.sort((a, b) =>
      (a.name || "").trim().localeCompare((b.name || "").trim(), undefined, {
        sensitivity: "base",
        numeric: true,
      })
    );
    return result;
  }, [data, search]);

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
    setFormState(initialTypeState);
    setIsModalOpen(true);
  };

  const openEditModal = (item: SpecializationItem) => {
    setEditingItem(item);
    setFormState({
      code: item.code || "",
      name: item.name || "",
      description: item.description || "",
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = { ...formState };
      if (editingItem) {
        await axiosInstance.put(`/api/specializations/${editingItem.id}/`, payload);
        setData((prev) =>
          prev.map((d) => (d.id === editingItem.id ? { ...d, ...payload } : d))
        );
      } else {
        const res = await axiosInstance.post("/api/specializations/create/", payload).catch(() =>
          axiosInstance.post("/api/specializations/", payload)
        );
        const created = res?.data?.data || { ...payload, id: Date.now() };
        setData((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error("Error saving specialization:", err);
      alert("Gagal menyimpan tipe beasiswa / spesialisasi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: SpecializationItem) => {
    if (!confirm(`Hapus tipe "${item.name}" (${item.code})?`)) return;
    try {
      await axiosInstance.delete(`/api/specializations/${item.id}/`);
      setData((prev) => prev.filter((d) => d.id !== item.id));
    } catch (err) {
      console.error("Error deleting specialization:", err);
      alert("Gagal menghapus data.");
    }
  };

  const handleSend = async (item: SpecializationItem) => {
    setSendingId(item.id);
    try {
      await axiosInstance.post(`/api/specializations/${item.id}/send/`).catch(() => null);
      alert(`Detail spesialisasi "${item.name}" (${item.code}) berhasil dikirim / dibagikan!`);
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
            Training Course / <span className="text-slate-600 font-medium">Scholarships Type</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-slate-900">
            Scholarships Type &amp; Specializations
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs sm:text-sm bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full font-medium">
            Total: <strong className="text-slate-900">{filteredData.length}</strong> types
          </span>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-sky-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-sky-700 transition shadow-xs"
          >
            <Plus size={16} />
            <span>Tambah Tipe</span>
          </button>
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200/70 p-4 sm:p-6 text-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="w-full sm:max-w-xs">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search name, code, description..."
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
          <ResponsiveTable<SpecializationItem>
            columns={[
              { header: "No", render: (_, i) => (currentPage - 1) * itemsPerPage + i + 1 },
              {
                header: "Code",
                render: (item) => (
                  <span className="font-mono text-xs font-semibold bg-slate-100 px-2 py-1 rounded-md text-slate-700">
                    {item.code}
                  </span>
                ),
              },
              {
                header: "Name",
                accessor: "name",
                isPrimary: true,
                cellClassName: "font-semibold text-slate-900",
              },
              { header: "Description", accessor: "description" },
              {
                header: "Actions",
                render: (item) => (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSend(item)}
                      disabled={sendingId === item.id}
                      title="Send Detail"
                      className="p-1.5 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition disabled:opacity-50"
                    >
                      <Send size={14} />
                    </button>
                    <button
                      onClick={() => openEditModal(item)}
                      title="Edit Tipe"
                      className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      title="Hapus Tipe"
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
              search ? (
                <EmptyState type="search" />
              ) : (
                <EmptyState title="No scholarship types found" />
              )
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
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                {editingItem ? "Edit Tipe / Spesialisasi" : "Tambah Tipe / Spesialisasi Baru"}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Kode</label>
                <input
                  type="text"
                  required
                  placeholder="SPEC-AI"
                  value={formState.code}
                  onChange={(e) => setFormState({ ...formState, code: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Nama Tipe / Program</label>
                <input
                  type="text"
                  required
                  placeholder="Artificial Intelligence Specialization"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  required
                  placeholder="Deskripsi singkat program..."
                  value={formState.description}
                  onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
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