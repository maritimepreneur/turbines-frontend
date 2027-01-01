// components/SignUpForm.tsx
'use client';

import { useState, FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from "lucide-react";
import axios from 'axios';
import axiosInstance from '@/lib/axios';

export default function SignUpForm() {
  const router = useRouter();
  const [accountType, setAccountType] = useState<"PARTICIPANT" | "EMPLOYEE">("PARTICIPANT");
  const [sameAddress, setSameAddress] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    full_name: '',
    email: '',
    handphone: '',
    password: '',
    confirm_password: '',
    nickname: '',
    gender: '',
    division: '',
    role: '',
    birth_place: '',
    birth_date: '',
    blood_type: '',
    religion: '',
    nationality: 'Indonesia',
    marital_status: '',
    ktp: '',
    npwp: '',
    driving_license: '',
    residence_address: '',
    permanent_address: '',
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    // Validasi password match
    if (formData.password !== formData.confirm_password) {
      setError('Password dan konfirmasi password tidak cocok');
      return;
    }

    // Validasi password minimal 8 karakter untuk semua alur
    if (formData.password.length < 8) {
      setError('Password minimal 8 karakter');
      return;
    }

    setIsLoading(true);

    try {
      const response = await axiosInstance.post('/api/auth/register', {
        username: formData.username,
        email: formData.email,
        full_name: accountType === "EMPLOYEE" ? formData.full_name : formData.full_name,
        handphone: accountType === "EMPLOYEE" ? formData.handphone : formData.handphone,
        account_type: accountType,
        nickname: formData.nickname,
        gender: formData.gender,
        division: formData.division,
        birth_place: formData.birth_place,
        birth_date: formData.birth_date,
        blood_type: formData.blood_type,
        religion: formData.religion,
        nationality: formData.nationality,
        marital_status: formData.marital_status,
        ktp: formData.ktp,
        npwp: formData.npwp,
        driving_license: formData.driving_license,
        residence_address: formData.residence_address,
        permanent_address: sameAddress ? formData.residence_address : formData.permanent_address,
        password: formData.password,
        confirm_password: formData.confirm_password,
        role: accountType === "EMPLOYEE" ? formData.role : 'SCHOLARSHIP_APPLICANT',
      });

      // Cek response success
      if (response.data.code === 201 || response.data.code === 200) {
        router.push(accountType === "EMPLOYEE" ? '/login?pending=true' : '/login?registered=true');
      } else {
        // Error dari API
        throw new Error(response.data.message || 'Registrasi gagal');
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        // Handle axios error
        setError(err.response?.data?.message || err.message || 'Terjadi kesalahan saat registrasi');
      } else {
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat registrasi');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Logo */}
      <div className="mb-6 flex justify-center">
        <Image
          src="/turbines_logo.jpeg"
          alt="Logo Maritim Muda"
          width={120}
          height={40}
          style={{ width: 'auto', height: 'auto' }}
        />
      </div>

      {/* Title */}
      <h1 className="text-xl text-black font-semibold italic mb-2 text-center">
        Create Account
      </h1>
      <p className="text-black text-xs mb-6 text-center">
        Sign up to get started with Turbines
      </p>

      {/* Error Message */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl">
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}

      {/* Username */}
      <label className="text-xs font-semibold text-black">Username</label>
      <input
        type="text"
        value={formData.username}
        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
        disabled={isLoading}
        required
        placeholder="Enter your username"
        className="w-full mt-1 mb-4 px-4 py-2 border border-blue-400 text-black rounded-xl focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
      />

      <label className="text-xs font-semibold text-black">Nama Lengkap</label>
      <input
        type="text"
        value={formData.full_name}
        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
        disabled={isLoading}
        required
        placeholder="Masukkan nama lengkap"
        className="w-full mt-1 mb-4 px-4 py-2 border border-blue-400 text-black rounded-xl focus:outline-none disabled:opacity-50"
      />

      {/* Email */}
      <label className="text-xs font-semibold text-black">Email</label>
      <input
        type="email"
        value={formData.email}
        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
        disabled={isLoading}
        required
        placeholder="Enter your email"
        className="w-full mt-1 mb-4 px-4 py-2 border border-blue-400 text-black rounded-xl focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
      />

      <label className="text-xs font-semibold text-black">Nomor Handphone</label>
      <input
        type="tel"
        value={formData.handphone}
        onChange={(e) => setFormData({ ...formData, handphone: e.target.value })}
        disabled={isLoading}
        required
        placeholder="+62..."
        className="w-full mt-1 mb-4 px-4 py-2 border border-blue-400 text-black rounded-xl focus:outline-none disabled:opacity-50"
      />

      <label className="text-xs font-semibold text-black">Jenis akun</label>
      <div className="grid grid-cols-2 gap-2 mt-1 mb-4">
        {(["PARTICIPANT", "EMPLOYEE"] as const).map((type) => (
          <button
            type="button"
            key={type}
            onClick={() => setAccountType(type)}
            className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
              accountType === type
                ? "border-sky-500 bg-sky-50 text-sky-700"
                : "border-slate-200 text-slate-600"
            }`}
          >
            {type === "PARTICIPANT" ? "Peserta Pelatihan" : "Karyawan"}
          </button>
        ))}
      </div>

      {accountType === "EMPLOYEE" && (
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Nickname (opsional)" value={formData.nickname} onChange={(value) => setFormData({ ...formData, nickname: value })} />
          <SelectField label="Gender" value={formData.gender} onChange={(value) => setFormData({ ...formData, gender: value })} options={[["MALE", "Male"], ["FEMALE", "Female"]]} required />
          <Field label="Division" value={formData.division} onChange={(value) => setFormData({ ...formData, division: value })} required />
          <Field label="Job title / Posisi" value={formData.role} onChange={(value) => setFormData({ ...formData, role: value })} required />
          <Field label="Tempat lahir (opsional)" value={formData.birth_place} onChange={(value) => setFormData({ ...formData, birth_place: value })} />
          <Field label="Tanggal lahir (opsional)" type="date" value={formData.birth_date} onChange={(value) => setFormData({ ...formData, birth_date: value })} />
          <SelectField label="Golongan darah (opsional)" value={formData.blood_type} onChange={(value) => setFormData({ ...formData, blood_type: value })} options={[["APLUS","A+"],["AMIN","A-"],["BPLUS","B+"],["BMIN","B-"],["OPLUS","O+"],["OMIN","O-"],["ABPLUS","AB+"],["ABMIN","AB-"]]} />
          <SelectField label="Agama (opsional)" value={formData.religion} onChange={(value) => setFormData({ ...formData, religion: value })} options={[["ISLAM","Islam"],["CHRISTIANITY","Christianity"],["HINDUISM","Hinduism"],["BUDDHISM","Buddhism"],["CONFUCIANISM","Confucianism"],["OTHER","Other"]]} />
          <Field label="Kewarganegaraan (opsional)" value={formData.nationality} onChange={(value) => setFormData({ ...formData, nationality: value })} />
          <SelectField label="Status menikah (opsional)" value={formData.marital_status} onChange={(value) => setFormData({ ...formData, marital_status: value })} options={[["SINGLE","Single"],["MARRIED","Married"],["DIVORCED","Divorced"],["WIDOWED","Widowed"],["SEPARATED","Separated"]]} />
          <Field label="KTP (opsional)" value={formData.ktp} onChange={(value) => setFormData({ ...formData, ktp: value })} />
          <Field label="NPWP (opsional)" value={formData.npwp} onChange={(value) => setFormData({ ...formData, npwp: value })} />
          <Field label="SIM (opsional)" value={formData.driving_license} onChange={(value) => setFormData({ ...formData, driving_license: value })} />
          <Field label="Alamat domisili (opsional)" value={formData.residence_address} onChange={(value) => setFormData({ ...formData, residence_address: value })} />
          <label className="flex items-center gap-2 text-xs text-slate-600 sm:col-span-2">
            <input type="checkbox" checked={sameAddress} onChange={(e) => setSameAddress(e.target.checked)} />
            Alamat tetap sama dengan domisili
          </label>
          {!sameAddress && <Field label="Alamat tetap (opsional)" value={formData.permanent_address} onChange={(value) => setFormData({ ...formData, permanent_address: value })} />}
        </div>
      )}

      {/* Password */}
      <div>
        <label className="text-xs text-black font-semibold">
          Password
        </label>
        <div className="relative mt-1 mb-4">
          <input
            type={showPassword ? 'text' : 'password'}
            value={formData.password}
            onChange={(e) =>
              setFormData({ ...formData, password: e.target.value })
            }
            disabled={isLoading}
            required
            placeholder="Enter your password"
            className="w-full px-4 py-2 pr-10 border text-black border-blue-400 rounded-xl focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center justify-center text-gray-500 hover:text-gray-700"
          >
            {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
          </button>
        </div>
      </div>

      {/* Confirm Password */}
      <div>
        <label className="text-xs text-black font-semibold">
          Confirm Password
        </label>

        <div className="relative mt-1 mb-4">
          <input
            type={showConfirmPassword ? "text" : "password"}
            value={formData.confirm_password}
            onChange={(e) =>
              setFormData({ ...formData, confirm_password: e.target.value })
            }
            disabled={isLoading}
            required
            placeholder="Confirm your password"
            className="w-full px-4 py-2 pr-10 border text-black border-blue-400 rounded-xl focus:outline-none disabled:opacity-50"
          />

          <button
            type="button"
            onClick={() =>
              setShowConfirmPassword(!showConfirmPassword)
            }
            className="absolute right-3 inset-y-0 flex items-center text-gray-500 hover:text-gray-700"
          >
            {showConfirmPassword ? (
              <Eye size={18} />
            ) : (
              <EyeOff size={18} />
            )}
          </button>
        </div>
      </div>

      {/* Button */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full bg-sky-500 hover:bg-sky-600 text-white py-2 rounded-xl font-medium mb-4 disabled:opacity-50 disabled:cursor-not-allowed transition"
      >
        {isLoading ? 'Creating Account...' : 'Sign Up'}
      </button>

      {/* Login Link */}
      <p className="text-xs text-center text-black">
        Already have an account?{' '}
        <Link href="/login" className="text-blue-500 font-medium">
          Login
        </Link>
      </p>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="text-xs font-semibold text-slate-700">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        className="mt-1 w-full rounded-lg border border-blue-400 px-3 py-2 text-sm font-normal text-black outline-none"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: [string, string][];
  required?: boolean;
}) {
  return (
    <label className="text-xs font-semibold text-slate-700">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required={required}
        className="mt-1 w-full rounded-lg border border-blue-400 px-3 py-2 text-sm font-normal text-black outline-none"
      >
        <option value="">Pilih</option>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
    </label>
  );
}