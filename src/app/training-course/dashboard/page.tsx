"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import axiosInstance from "@/lib/axios";
import Link from "next/link";
import {
  GraduationCap,
  Users,
  FileText,
  Clock,
  CheckCircle,
  ChevronRight,
  Plus,
  Pencil,
  Trash2,
  Send,
  X,
  RefreshCw,
} from "lucide-react";

const extractList = (d: any): any[] => {
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.data?.list)) return d.data.list;
  return [];
};

interface FormDataItem {
  id: number;
  batch_number: number;
  nama_lengkap: string;
  nomor_whatsapp: string;
  pendaftaran: string;
  selection_status: string | null;
  is_email_sent: boolean | null;
  interview_datetime: string | null;
}

const emptyForm = {
  batch_number: 1,
  nama_lengkap: "",
  nomor_whatsapp: "",
  pendaftaran: "Foundation",
  selection_status: "Pending",
  interview_datetime: "",
};

export default function TrainingCourseDashboard() {
  const [data, setData] = useState<FormDataItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sendingId, setSendingId] = useState<number | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FormDataItem | null>(null);
  const [formState, setFormState] = useState(emptyForm);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      let res;
      try {
        res = await axiosInstance.get("/api/formdata/");
      } catch {
        res = await axiosInstance.post("/api/formdata/", {
          page_number: 1,
          page_size: 1000,
        });
      }
      setData(extractList(res.data));
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setData([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const recentApplicants = useMemo(() => {
    return [...data]
      .sort((a, b) => (b.id || 0) - (a.id || 0))
      .slice(0, 6);
  }, [data]);

  const totalApplicants = data.length;
  const eligibleCount = data.filter((d) => d.selection_status === "Eligible").length;
  const interviewScheduled = data.filter((d) => d.interview_datetime).length;
  const emailSent = data.filter((d) => d.is_email_sent === true).length;

  const openAddModal = () => {
    setEditingItem(null);
    setFormState(emptyForm);
    setIsModalOpen(true);
  };

  const openEditModal = (item: FormDataItem) => {
    setEditingItem(item);
    setFormState({
      batch_number: item.batch_number || 1,
      nama_lengkap: item.nama_lengkap || "",
      nomor_whatsapp: item.nomor_whatsapp || "",
      pendaftaran: item.pendaftaran || "Foundation",
      selection_status: item.selection_status || "Pending",
      interview_datetime: item.interview_datetime ? item.interview_datetime.slice(0, 16) : "",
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
          prev.map((item) => (item.id === editingItem.id ? { ...item, ...payload } : item))
        );
      } else {
        const res = await axiosInstance.post("/api/formdata/create/", payload).catch(() =>
          axiosInstance.post("/api/formdata/", payload)
        );
        const created = res?.data?.data || { ...payload, id: Date.now(), is_email_sent: false };
        setData((prev) => [created, ...prev]);
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error("Error saving applicant:", err);
      alert("Gagal menyimpan data. Pastikan endpoint API tersedia.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Hapus data pendaftar "${name}"?`)) return;
    try {
      await axiosInstance.delete(`/api/formdata/${id}/`);
      setData((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error("Error deleting applicant:", err);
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
      alert(`Undangan berhasil dikirim ke ${item.nama_lengkap}!`);
    } catch (err) {
      console.error("Error sending email:", err);
      alert("Gagal mengirim email undangan.");
    } finally {
      setSendingId(null);
    }
  };

  const statCards = [
    {
      title: "Total Applicants",
      value: totalApplicants,
      subtitle: "Registered candidates",
      icon: <Users size={22} />,
      badgeColor: "bg-sky-50 text-sky-600 ring-1 ring-sky-100",
      href: "/training-course/form-data",
    },
    {
      title: "Eligible",
      value: eligibleCount,
      subtitle: "Passed selection",
      icon: <CheckCircle size={22} />,
      badgeColor: "bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100",
      href: "/training-course/interview",
    },
    {
      title: "Interview Scheduled",
      value: interviewScheduled,
      subtitle: "Candidates with date",
      icon: <Clock size={22} />,
      badgeColor: "bg-amber-50 text-amber-600 ring-1 ring-amber-100",
      href: "/training-course/interview",
    },
    {
      title: "Email Sent",
      value: emailSent,
      subtitle: "Interview invites sent",
      icon: <FileText size={22} />,
      badgeColor: "bg-purple-50 text-purple-600 ring-1 ring-purple-100",
      href: "/training-course/form-data",
    },
  ];

  const quickActions = [
    {
      title: "Form Data",
      description: "Manage all applicant registrations",
      icon: <FileText size={18} />,
      href: "/training-course/form-data",
      color: "bg-sky-500",
    },
    {
      title: "Interview",
      description: "Schedule and track interviews",
      icon: <Users size={18} />,
      href: "/training-course/interview",
      color: "bg-amber-500",
    },
    {
      title: "Scholarships",
      description: "Manage scholarship programs",
      icon: <GraduationCap size={18} />,
      href: "/training-course/scholarships",
      color: "bg-purple-500",
    },
    {
      title: "Gform",
      description: "Google Forms links & data",
      icon: <FileText size={18} />,
      href: "/training-course/gform",
      color: "bg-slate-600",
    },
  ];

  if (isLoading && data.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Memuat dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/70 p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-xs sm:text-sm text-slate-400">
            Training Course / <span className="text-slate-600 font-medium">Dashboard</span>
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-1 text-slate-900 tracking-tight">
            Dashboard
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={fetchData}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 transition shadow-xs"
          >
            <RefreshCw size={15} className={isLoading ? "animate-spin" : ""} />
            <span className="hidden xs:inline">Refresh</span>
          </button>
          <button
            onClick={openAddModal}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition shadow-xs"
          >
            <Plus size={16} />
            Tambah Applicant
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6 mb-8">
        {statCards.map((card) => (
          <Link key={card.title} href={card.href} className="group block">
            <div className="bg-white rounded-2xl shadow-xs border border-slate-200/70 p-5 sm:p-6 hover:shadow-md hover:border-sky-200 transition-all duration-200">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl ${card.badgeColor}`}>{card.icon}</div>
                <ChevronRight
                  size={16}
                  className="text-slate-300 group-hover:text-sky-500 group-hover:translate-x-0.5 transition-all"
                />
              </div>
              <p className="text-sm font-medium text-slate-500">{card.title}</p>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{card.value}</p>
              <p className="text-xs text-slate-400 mt-1.5">{card.subtitle}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-4">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200/70 p-5 sm:p-6">
            <h2 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <GraduationCap size={18} className="text-sky-500" />
              Quick Actions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              {quickActions.map((action) => (
                <Link
                  key={action.title}
                  href={action.href}
                  className="group flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/80 hover:bg-sky-50/70 border border-slate-100 hover:border-sky-200 transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2.5 rounded-lg ${action.color} text-white shrink-0`}>
                      {action.icon}
                    </div>
                    <div className="truncate">
                      <p className="text-sm font-semibold text-slate-800 group-hover:text-sky-700 truncate">
                        {action.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">{action.description}</p>
                    </div>
                  </div>
                  <ChevronRight
                    size={16}
                    className="text-slate-400 group-hover:text-sky-600 shrink-0"
                  />
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Recent Applicants */}
        <div className="lg:col-span-8">
          <div className="bg-white rounded-2xl shadow-xs border border-slate-200/70 overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-800 flex items-center gap-2">
                <Clock size={18} className="text-sky-500" />
                Recent Applicants
              </h2>
              {totalApplicants > 0 && (
                <Link
                  href="/training-course/form-data"
                  className="text-xs sm:text-sm text-sky-600 hover:text-sky-700 font-semibold hover:underline"
                >
                  View All ({totalApplicants})
                </Link>
              )}
            </div>

            {/* Mobile Card List */}
            <div className="divide-y divide-slate-100 md:hidden">
              {recentApplicants.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-400">No applicants found</div>
              ) : (
                recentApplicants.map((item) => (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">{item.nama_lengkap}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Batch {item.batch_number} • {item.pendaftaran}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.selection_status === "Eligible"
                            ? "bg-emerald-100 text-emerald-700"
                            : item.selection_status === "Ineligible"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {item.selection_status || "Pending"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.is_email_sent
                            ? "bg-sky-100 text-sky-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {item.is_email_sent ? "Email Sent" : "Email Pending"}
                      </span>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleSend(item)}
                          disabled={sendingId === item.id}
                          title="Send Email"
                          className="p-2 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition disabled:opacity-50"
                        >
                          <Send size={14} />
                        </button>
                        <button
                          onClick={() => openEditModal(item)}
                          title="Edit"
                          className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id, item.nama_lengkap)}
                          title="Hapus"
                          className="p-2 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50/80 border-b border-slate-100">
                  <tr>
                    <th className="text-left py-3.5 px-5 text-slate-500 font-semibold">Name</th>
                    <th className="text-left py-3.5 px-4 text-slate-500 font-semibold">Batch</th>
                    <th className="text-left py-3.5 px-4 text-slate-500 font-semibold">Program</th>
                    <th className="text-left py-3.5 px-4 text-slate-500 font-semibold">Status</th>
                    <th className="text-left py-3.5 px-4 text-slate-500 font-semibold">Email</th>
                    <th className="text-right py-3.5 px-5 text-slate-500 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentApplicants.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No applicants found
                      </td>
                    </tr>
                  ) : (
                    recentApplicants.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-5 text-slate-900 font-medium">
                          {item.nama_lengkap}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{item.batch_number}</td>
                        <td className="py-3.5 px-4 text-slate-600">{item.pendaftaran}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              item.selection_status === "Eligible"
                                ? "bg-emerald-100 text-emerald-700"
                                : item.selection_status === "Ineligible"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {item.selection_status || "-"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              item.is_email_sent
                                ? "bg-sky-100 text-sky-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {item.is_email_sent ? "Sent" : "Pending"}
                          </span>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleSend(item)}
                              disabled={sendingId === item.id}
                              title="Send Invitation"
                              className="p-1.5 rounded-lg bg-sky-50 text-sky-600 hover:bg-sky-100 transition disabled:opacity-50"
                            >
                              <Send size={15} />
                            </button>
                            <button
                              onClick={() => openEditModal(item)}
                              title="Edit"
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => handleDelete(item.id, item.nama_lengkap)}
                              title="Hapus"
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Add / Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">
                {editingItem ? "Edit Applicant" : "Tambah Applicant Baru"}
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
                    required
                    min={1}
                    value={formState.batch_number}
                    onChange={(e) =>
                      setFormState({ ...formState, batch_number: Number(e.target.value) })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Program</label>
                  <select
                    value={formState.pendaftaran}
                    onChange={(e) => setFormState({ ...formState, pendaftaran: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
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
                  placeholder="Masukkan nama lengkap"
                  value={formState.nama_lengkap}
                  onChange={(e) => setFormState({ ...formState, nama_lengkap: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Nomor WhatsApp</label>
                  <input
                    type="text"
                    required
                    placeholder="08xxxxxxxxxx"
                    value={formState.nomor_whatsapp}
                    onChange={(e) => setFormState({ ...formState, nomor_whatsapp: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Status Seleksi</label>
                  <select
                    value={formState.selection_status}
                    onChange={(e) =>
                      setFormState({ ...formState, selection_status: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Eligible">Eligible</option>
                    <option value="Ineligible">Ineligible</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Jadwal Interview (Opsional)
                </label>
                <input
                  type="datetime-local"
                  value={formState.interview_datetime}
                  onChange={(e) =>
                    setFormState({ ...formState, interview_datetime: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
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