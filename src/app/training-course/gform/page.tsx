"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import axiosInstance from "@/lib/axios";
import { SearchBar } from "@/components/table/SearchBar";
import { Pagination } from "@/components/table/Pagination";
import { ResponsiveTable } from "@/components/table/ResponsiveTable";
import { EmptyState } from "@/components/table/EmptyState";
import { Plus, Pencil, Trash2, Send, RefreshCw, ExternalLink, X } from "lucide-react";

interface GformItem {
  id: number;
  url: string;
  name: string;
  batch: number;
  date: string;
  type: string;
  category: string;
}

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.data?.list)) return d.data.list;
  return [];
};

const initialGformState = {
  batch: 1,
  name: "",
  url: "",
  type: "Registration",
  category: "General",
  date: new Date().toISOString().split("T")[0],
};

export default function GformPage() {
  const [data, setData] = useState<GformItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modal & Action States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GformItem | null>(null);
  const [formState, setFormState] = useState(initialGformState);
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
        res = await axiosInstance.get("/api/gform/");
      } catch {
        res = await axiosInstance.post("/api/gform/", { page_number: 1, page_size: 1000 });
      }
      setData(extractList(res.data));
    } catch (err) {
      console.error("Error fetching gform:", err);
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
          item.category?.toLowerCase().includes(q) ||
          item.type?.toLowerCase().includes(q)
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
    setFormState(initialGformState);
    setIsModalOpen(true);
  };

  const openEditModal = (item: GformItem) => {
    setEditingItem(item);
    setFormState({
      batch: item.batch || 1,
      name: item.name || "",
      url: item.url || "",
      type: item.type || "Registration",
      category: item.category || "General",
      date: item.date ? item.date.split("T")[0] : new Date().toISOString().split("T")[0],
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = { ...formState, batch: Number(formState.batch) };
      if (editingItem) {
        await axiosInstance.put(`/api/gform/${editingItem.id}/`, payload);
        setData((prev) =>
          prev.map((d) => (d.id === editingItem.id ? { ...d, ...payload } : d))
        );
      } else {
        const res = await axiosInstance.post("/api/gform/create/", payload).catch(() =>
          axiosInstance.post("/api/gform/", payload)
        );
        const created = res?.data?.data || { ...payload, id: Date.now() };
        setData((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error("Error saving gform:", err);
      alert("Gagal menyimpan Google Form.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: GformItem) => {
    if (!confirm(`Hapus Google Form "${item.name}"?`)) return;
    try {
      await axiosInstance.delete(`/api/gform/${item.id}/`);
      setData((prev) => prev.filter((d) => d.id !== item.id));
    } catch (err) {
      console.error("Error deleting gform:", err);
      alert("Gagal menghapus Google Form.");
    }
  };

  const handleSend = async (item: GformItem) => {
    setSendingId(item.id);
    try {
      if (navigator.clipboard && item.url) {
        await navigator.clipboard.writeText(item.url);
      }
      await axiosInstance.post(`/api/gform/${item.id}/send/`).catch(() => null);
      alert(`Link form "${item.name}" telah disalin & siap dibagikan:\n${item.url}`);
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
            Training Course / <span className="text-slate-600 font-medium">Gform</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-slate-900">Google Forms</h1>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs sm:text-sm bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full font-medium">
            Total: <strong className="text-slate-900">{filteredData.length}</strong> forms
          </span>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-sky-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-sky-700 transition shadow-xs"
          >
            <Plus size={16} />
            <span>Tambah Form</span>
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
              placeholder="Search form name, category..."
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
          <ResponsiveTable<GformItem>
            columns={[
              { header: "No", render: (_, i) => (currentPage - 1) * itemsPerPage + i + 1 },
              { header: "Batch", accessor: "batch" },
              {
                header: "Name",
                accessor: "name",
                isPrimary: true,
                cellClassName: "font-semibold text-slate-900",
              },
              { header: "Type", accessor: "type" },
              { header: "Category", accessor: "category" },
              {
                header: "Date",
                render: (item) =>
                  item.date ? new Date(item.date).toLocaleDateString("id-ID") : "-",
              },
              {
                header: "URL",
                render: (item) =>
                  item.url ? (
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sky-600 hover:underline text-xs font-medium"
                    >
                      Open Form <ExternalLink size={12} />
                    </a>
                  ) : (
                    "-"
                  ),
              },
              {
                header: "Actions",
                render: (item) => (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSend(item)}
                      disabled={sendingId === item.id}
                      title="Send / Copy Form Link"
                      className="p-1.5 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition disabled:opacity-50"
                    >
                      <Send size={14} />
                    </button>
                    <button
                      onClick={() => openEditModal(item)}
                      title="Edit Form"
                      className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      title="Hapus Form"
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
              search ? <EmptyState type="search" /> : <EmptyState title="No Google Forms found" />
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
                {editingItem ? "Edit Google Form" : "Tambah Google Form Baru"}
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
                  <label className="block font-medium text-slate-700 mb-1">Batch</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formState.batch}
                    onChange={(e) => setFormState({ ...formState, batch: Number(e.target.value) })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={formState.date}
                    onChange={(e) => setFormState({ ...formState, date: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">Nama Form</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Form Pendaftaran Batch 5"
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">URL Google Form</label>
                <input
                  type="url"
                  required
                  placeholder="https://docs.google.com/forms/..."
                  value={formState.url}
                  onChange={(e) => setFormState({ ...formState, url: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Type</label>
                  <input
                    type="text"
                    required
                    value={formState.type}
                    onChange={(e) => setFormState({ ...formState, type: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Category</label>
                  <input
                    type="text"
                    required
                    value={formState.category}
                    onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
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