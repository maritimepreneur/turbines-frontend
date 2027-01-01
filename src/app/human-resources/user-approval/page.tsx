"use client";

import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import axiosInstance from "@/lib/axios";

interface PendingUser {
  id: number;
  username: string;
  email: string;
  approval_status: string;
  employee?: {
    full_name: string;
    handphone: string;
    division: string;
    role: string;
  } | null;
}

interface CustomRole {
  id: number;
  name: string;
  is_active: boolean;
}

export default function UserApprovalPage() {
  const [users, setUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [selectedRoles, setSelectedRoles] = useState<Record<number, string>>({});

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [usersResponse, rolesResponse] = await Promise.all([
        axiosInstance.get("/api/auth/employee-approvals"),
        axiosInstance.get("/api/roles"),
      ]);
      setUsers(usersResponse.data.data || []);
      setRoles((rolesResponse.data.data || []).filter((role: CustomRole) => role.is_active));
    } catch (fetchError) {
      setError(axios.isAxiosError(fetchError)
        ? fetchError.response?.data?.message || "Gagal memuat pendaftaran"
        : "Gagal memuat pendaftaran");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const updateStatus = async (userId: number, action: "approve" | "reject") => {
    setActionId(userId);
    setError("");
    setNotice("");
    try {
      const response = await axiosInstance.post(
        `/api/auth/employee-approvals/${userId}/${action}`,
        action === "approve"
          ? {
              custom_role_id: selectedRoles[userId]
                ? Number(selectedRoles[userId])
                : null,
            }
          : {},
      );
      setNotice(response.data.message);
      await fetchUsers();
    } catch (actionError) {
      setError(axios.isAxiosError(actionError)
        ? actionError.response?.data?.message || "Tindakan gagal"
        : "Tindakan gagal");
    } finally {
      setActionId(null);
    }
  };

  return (
    <div>
      <div className="mb-5">
        <p className="text-sm text-slate-500">Human Resources / <span className="text-slate-700">User Approval</span></p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">User Approval</h1>
      </div>

      {error && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="mb-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">Memuat pendaftaran karyawan...</p>
        ) : users.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">Tidak ada pendaftaran karyawan yang menunggu persetujuan.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {users.map((pendingUser) => (
              <article key={pendingUser.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className="font-semibold text-slate-900">{pendingUser.employee?.full_name || pendingUser.username}</h2>
                  <p className="break-all text-sm text-slate-500">{pendingUser.email}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {pendingUser.employee?.division || "-"} • {pendingUser.employee?.role || "-"} • {pendingUser.employee?.handphone || "-"}
                  </p>
                </div>
                <div className="flex gap-2">
                  {pendingUser.approval_status && (
                    <select
                      value={selectedRoles[pendingUser.id] || ""}
                      onChange={(event) =>
                        setSelectedRoles((current) => ({
                          ...current,
                          [pendingUser.id]: event.target.value,
                        }))
                      }
                      aria-label="Pilih custom role"
                      className="rounded-lg border border-slate-200 px-2 py-2 text-sm"
                    >
                      <option value="">Gunakan role lama</option>
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>{role.name}</option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    disabled={actionId === pendingUser.id}
                    onClick={() => void updateStatus(pendingUser.id, "reject")}
                    className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    disabled={actionId === pendingUser.id}
                    onClick={() => void updateStatus(pendingUser.id, "approve")}
                    className="rounded-lg bg-sky-700 px-3 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50"
                  >
                    Approve
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
