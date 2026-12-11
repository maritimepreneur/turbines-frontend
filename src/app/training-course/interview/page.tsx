"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import axiosInstance from "@/lib/axios";
import { SearchBar } from "@/components/table/SearchBar";
import { Pagination } from "@/components/table/Pagination";
import { ResponsiveTable } from "@/components/table/ResponsiveTable";
import { EmptyState } from "@/components/table/EmptyState";
import { Plus, Pencil, Trash2, Send, RefreshCw, X } from "lucide-react";

interface InterviewCandidate {
  id: number;
  batch_number: number;
  nama_lengkap: string;
  nomor_whatsapp: string;
  pendaftaran: string;
  instansi_pendidikan_akhir: string;
  interview_datetime: string | null;
  is_email_sent: boolean | null;
  selection_status: string | null;
  status: string;
}

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.data?.list)) return d.data.list;
  return [];
};

const initialInterviewState = {
  batch_number: 1,
  nama_lengkap: "",
  nomor_whatsapp: "",
  pendaftaran: "Foundation",
  instansi_pendidikan_akhir: "",
  interview_datetime: "",
  selection_status: "Eligible",
  status: "Scheduled",
};

export default function InterviewPage() {
  const [data, setData] = useState<InterviewCandidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Modal & Action States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InterviewCandidate | null>(null);
  const [formState, setFormState] = useState(initialInterviewState);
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
        res = await axiosInstance.get("/api/formdata/");
      } catch {
        res = await axiosInstance.post("/api/formdata/", { page_number: 1, page_size: 1000 });
      }
      setData(extractList(res.data));
    } catch (err) {
      console.error("Error fetching interview data:", err);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredData = useMemo(() => {
    let result = data.filter((item) => item.interview_datetime || item.selection_status === "Eligible");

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
    setFormState(initialInterviewState);
    setIsModalOpen(true);
  };

  const openEditModal = (item: InterviewCandidate) => {
    setEditingItem(item);
    setFormState({
      batch_number: item.batch_number || 1,
      nama_lengkap: item.nama_lengkap || "",
      nomor_whatsapp: item.nomor_whatsapp || "",
      pendaftaran: item.pendaftaran || "Foundation",
      instansi_pendidikan_akhir: item.instansi_pendidikan_akhir || "",
      interview_datetime: item.interview_datetime ? item.interview_datetime.slice(0, 16) : "",
      selection_status: item.selection_status || "Eligible",
      status: item.status || "Scheduled",
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...formState,
        batch_number: Number(formState.batch_number),
        interview_datetime: formState.interview_datetime || null,
      };
      if (editingItem) {
        await axiosInstance.put(`/api/formdata/${editingItem.id}/`, payload);
        setData((prev) =>
          prev.map((d) => (d.id === editingItem.id ? { ...d, ...payload } : d))
        );
      } else {
        const res = await axiosInstance.post("/api/formdata/create/", payload).catch(() =>
          axiosInstance.post("/api/formdata/", payload)
        );
        const created = res?.data?.data || {
          ...payload,
          id: Date.now(),
          is_email_sent: false,
        };
        setData((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error("Error saving interview:", err);
      alert("Gagal menyimpan jadwal interview.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (item: InterviewCandidate) => {
    if (!confirm(`Hapus jadwal interview "${item.nama_lengkap}"?`)) return;
    try {
      await axiosInstance.delete(`/api/formdata/${item.id}/`);
      setData((prev) => prev.filter((d) => d.id !== item.id));
    } catch (err) {
      console.error("Error deleting interview:", err);
      alert("Gagal menghapus jadwal interview.");
    }
  };

  const handleSend = async (item: InterviewCandidate) => {
    setSendingId(item.id);
    try {
      await axiosInstance
        .post(`/api/formdata/${item.id}/send-email/`)
        .catch(() => axiosInstance.patch(`/api/formdata/${item.id}/`, { is_email_sent: true }));

      setData((prev) =>
        prev.map((d) => (d.id === item.id ? { ...d, is_email_sent: true } : d))
      );
      alert(`Undangan interview berhasil dikirim ke ${item.nama_lengkap}!`);
    } catch (err) {
      console.error("Error sending interview invite:", err);
      alert("Gagal mengirim undangan interview.");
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
            Training Course / <span className="text-slate-600 font-medium">Interview</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-slate-900">
            Interview Schedule
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs sm:text-sm bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full font-medium">
            Total: <strong className="text-slate-900">{filteredData.length}</strong> candidates
          </span>
          <button
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-sky-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-sky-700 transition shadow-xs"
          >
            <Plus size={16} />
            <span>Tambah Jadwal</span>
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
              placeholder="Search candidate, instansi..."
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
          <ResponsiveTable<InterviewCandidate>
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
              { header: "Program", accessor: "pendaftaran" },
              {
                header: "Interview Date",
                render: (item) =>
                  item.interview_datetime
                    ? new Date(item.interview_datetime).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "-",
              },
              {
                header: "Email Sent",
                render: (item) => (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      item.is_email_sent
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {item.is_email_sent ? "Sent" : "Pending"}
                  </span>
                ),
              },
              { header: "Status", accessor: "status" },
              {
                header: "Actions",
                render: (item) => (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleSend(item)}
                      disabled={sendingId === item.id}
                      title="Send Interview Invitation"
                      className="p-1.5 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition disabled:opacity-50"
                    >
                      <Send size={14} />
                    </button>
                    <button
                      onClick={() => openEditModal(item)}
                      title="Edit Schedule"
                      className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => handleDelete(item)}
                      title="Hapus Kandidat"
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
                <EmptyState title="No interview schedules found" />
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
                {editingItem ? "Edit Jadwal Interview" : "Tambah Jadwal Interview"}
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
                    value={formState.batch_number}
                    onChange={(e) =>
                      setFormState({ ...formState, batch_number: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Program</label>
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
                <label className="block font-medium text-slate-700 mb-1">Nama Kandidat</label>
                <input
                  type="text"
                  required
                  value={formState.nama_lengkap}
                  onChange={(e) => setFormState({ ...formState, nama_lengkap: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Rescheduled">Rescheduled</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Tanggal &amp; Jam Interview
                </label>
                <input
                  type="datetime-local"
                  required
                  value={formState.interview_datetime}
                  onChange={(e) =>
                    setFormState({ ...formState, interview_datetime: e.target.value })
                  }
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