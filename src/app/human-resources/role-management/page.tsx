"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import axios from "axios";
import axiosInstance from "@/lib/axios";
import { useAuth } from "@/contexts/AuthContext";

interface CustomRole {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  permissions: string[];
  is_active: boolean;
}

interface RoleUser {
  id: number;
  username: string;
  email: string;
  role: string;
  custom_role?: { id: number; name: string } | null;
}

const permissionGroups = [
  ["BizDev", ["bizdev.view", "bizdev.manage"]],
  ["Finance", ["finance.view", "finance.manage"]],
  ["Operation", ["operation.view", "operation.manage"]],
  ["Human Resources", ["hr.view", "hr.manage"]],
  ["Training Course", ["training.view", "training.manage", "training.interview"]],
  ["Employee Self-Service", ["employee.self"]],
  ["System Admin", ["users.approve", "roles.manage"]],
] as const;

export default function RoleManagementPage() {
  const { hasPermission } = useAuth();
  const [roles, setRoles] = useState<CustomRole[]>([]);
  const [users, setUsers] = useState<RoleUser[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [permissions, setPermissions] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [rolesResponse, usersResponse] = await Promise.all([
        axiosInstance.get("/api/roles"),
        axiosInstance.get("/api/roles/users"),
      ]);
      setRoles(rolesResponse.data.data || []);
      setUsers(usersResponse.data.data || []);
    } catch (fetchError) {
      setError(axios.isAxiosError(fetchError)
        ? fetchError.response?.data?.message || "Gagal memuat role"
        : "Gagal memuat role");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const togglePermission = (permission: string) => {
    setPermissions((current) =>
      current.includes(permission)
        ? current.filter((item) => item !== permission)
        : [...current, permission],
    );
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setDescription("");
    setPermissions([]);
  };

  const submitRole = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = { name, description, permissions };
      if (editingId) {
        await axiosInstance.put(`/api/roles/${editingId}`, payload);
        setNotice("Custom role berhasil diperbarui.");
      } else {
        await axiosInstance.post("/api/roles", payload);
        setNotice("Custom role berhasil dibuat.");
      }
      resetForm();
      await fetchData();
    } catch (saveError) {
      setError(axios.isAxiosError(saveError)
        ? saveError.response?.data?.message || "Gagal menyimpan role"
        : "Gagal menyimpan role");
    } finally {
      setSaving(false);
    }
  };

  const editRole = (role: CustomRole) => {
    setEditingId(role.id);
    setName(role.name);
    setDescription(role.description || "");
    setPermissions(role.permissions || []);
  };

  const deleteRole = async (role: CustomRole) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await axiosInstance.delete(`/api/roles/${role.id}`);
      setNotice("Custom role berhasil dihapus.");
      await fetchData();
    } catch (deleteError) {
      setError(axios.isAxiosError(deleteError)
        ? deleteError.response?.data?.message || "Gagal menghapus role"
        : "Gagal menghapus role");
    } finally {
      setSaving(false);
    }
  };

  const assignRole = async (userId: number, roleId: string) => {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await axiosInstance.patch(`/api/roles/users/${userId}/assign`, {
        custom_role_id: roleId ? Number(roleId) : null,
      });
      setNotice("Hak akses pengguna berhasil diperbarui.");
      await fetchData();
    } catch (assignError) {
      setError(axios.isAxiosError(assignError)
        ? assignError.response?.data?.message || "Gagal menetapkan role"
        : "Gagal menetapkan role");
    } finally {
      setSaving(false);
    }
  };

  if (!hasPermission("roles.manage", "users.approve")) {
    return <p className="text-sm text-slate-500">Anda tidak memiliki akses ke halaman ini.</p>;
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-slate-500">Human Resources / <span className="text-slate-700">Role & Akses</span></p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">Role & Akses</h1>
      </div>

      {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      {notice && <p role="status" className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</p>}

      <section className="grid gap-5 xl:grid-cols-[380px_1fr]">
        <form onSubmit={submitRole} className="h-fit rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 font-semibold text-slate-900">{editingId ? "Edit Custom Role" : "Buat Custom Role"}</h2>
          <label className="block text-sm font-medium text-slate-700">
            Nama Role
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5"
            />
          </label>
          <label className="mt-3 block text-sm font-medium text-slate-700">
            Deskripsi
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5"
            />
          </label>

          <div className="mt-4 space-y-3">
            {permissionGroups.map(([groupName, groupPermissions]) => (
              <fieldset key={groupName} className="rounded-lg border border-slate-200 p-3">
                <legend className="px-1 text-xs font-semibold text-slate-700">{groupName}</legend>
                {groupPermissions.map((permission) => (
                  <label key={permission} className="flex items-center gap-2 py-1 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={permissions.includes(permission)}
                      onChange={() => togglePermission(permission)}
                    />
                    {permission}
                  </label>
                ))}
              </fieldset>
            ))}
          </div>

          <div className="mt-4 flex gap-2">
            {editingId && (
              <button type="button" onClick={resetForm} className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                Batal
              </button>
            )}
            <button type="submit" disabled={saving} className="flex-1 rounded-lg bg-sky-700 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">
              {saving ? "Menyimpan..." : editingId ? "Perbarui Role" : "Buat Role"}
            </button>
          </div>
        </form>

        <div className="space-y-5">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Daftar Custom Role</h2>
            {loading ? (
              <p className="p-6 text-center text-sm text-slate-500">Memuat...</p>
            ) : roles.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">Belum ada custom role.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {roles.map((role) => (
                  <article key={role.id} className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-slate-900">{role.name}</h3>
                        <p className="text-xs text-slate-500">{role.slug}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => editRole(role)} className="text-sm text-sky-700">Edit</button>
                        <button type="button" onClick={() => void deleteRole(role)} disabled={saving} className="text-sm text-rose-700">Hapus</button>
                      </div>
                    </div>
                    <p className="mt-2 break-words text-sm text-slate-600">{role.permissions.join(", ") || "Tidak ada permission"}</p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <h2 className="border-b border-slate-100 px-4 py-3 font-semibold text-slate-900">Tetapkan Role ke Pengguna</h2>
            {users.map((user) => (
              <div key={user.id} className="flex flex-col gap-2 border-b border-slate-100 p-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-slate-900">{user.username}</p>
                  <p className="break-all text-xs text-slate-500">{user.email} • Role lama: {user.role}</p>
                </div>
                <select
                  value={user.custom_role?.id || ""}
                  onChange={(event) => void assignRole(user.id, event.target.value)}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Gunakan role lama</option>
                  {roles.filter((role) => role.is_active).map((role) => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </select>
              </div>
            ))}
          </section>
        </div>
      </section>
    </div>
  );
}
