import axiosInstance from "@/lib/axios";

<<<<<<< HEAD
export type ScholarshipTypeKey = "fully" | "partial_a" | "partial_b";
export type ScholarshipCategoryKey = "individual" | "corporate" | "student" | "retired";
=======
export type ScholarshipStatus = "Active" | "Deactive";

export type ScholarshipMeta = {
  created_at: string | null;
  updated_at: string | null;
  created_by: number | null;
  updated_by: number | null;
};
>>>>>>> origin/production

export type Scholarship = {
  id: number;
  name: string;
<<<<<<< HEAD
  status: "Active" | "Deactive";
=======
  status: ScholarshipStatus;
>>>>>>> origin/production
  date: string;
  end_date: string | null;
  batch_label: string | null;
  type: string;
  category: string;
  original_price: number;
  discount: number;
  price: number;
  code: string;
  quota: number;
  benefits: string[];
  eligibility: string[];
  reference_url: string | null;
<<<<<<< HEAD
};

export type CreateScholarshipPayload = {
  name: string;
  date: string;
  end_date: string | null;
  batch_label: string;
=======
  meta?: ScholarshipMeta;
};

export type ScholarshipTypeKey = "fully" | "partial_a" | "partial_b";
export type ScholarshipCategoryKey = "individual" | "corporate" | "student" | "retired";

export type CreateScholarshipPayload = {
  name: string;
  date: string;
  end_date?: string | null;
  batch_label?: string | null;
>>>>>>> origin/production
  type: ScholarshipTypeKey;
  category: ScholarshipCategoryKey;
  original_price: number;
  discount: number;
<<<<<<< HEAD
  quota: number;
  benefits: string[];
  eligibility: string[];
  reference_url: string;
};

export type UpdateScholarshipPayload = Partial<CreateScholarshipPayload> & {
  status?: "ACTIVE" | "DEACTIVE";
=======
  quota?: number;
  benefits?: string[];
  eligibility?: string[];
  reference_url?: string | null;
};

export type UpdateScholarshipPayload = {
  name?: string;
  date?: string;
  end_date?: string | null;
  batch_label?: string | null;
  status?: "ACTIVE" | "DEACTIVE";
  type?: ScholarshipTypeKey | string;
  category?: ScholarshipCategoryKey | string;
  original_price?: number;
  discount?: number;
  quota?: number;
  benefits?: string[];
  eligibility?: string[];
  reference_url?: string | null;
>>>>>>> origin/production
};

export const SCHOLARSHIP_TYPE_OPTIONS: Array<{
  key: ScholarshipTypeKey;
  label: string;
}> = [
  { key: "fully", label: "Fully Funded" },
  { key: "partial_a", label: "Partial Funded A" },
  { key: "partial_b", label: "Partial Funded B" },
];

export const SCHOLARSHIP_CATEGORY_OPTIONS: Array<{
  key: ScholarshipCategoryKey;
  label: string;
}> = [
  { key: "individual", label: "Individual Member" },
  { key: "student", label: "Student Member" },
  { key: "corporate", label: "Corporate Member" },
  { key: "retired", label: "Retired Member" },
];

<<<<<<< HEAD
export function getScholarshipTypeKey(value: string): ScholarshipTypeKey | null {
  const normalized = value.trim().toLowerCase();
  return (
    SCHOLARSHIP_TYPE_OPTIONS.find(
      (option) =>
        option.key === normalized || option.label.toLowerCase() === normalized,
    )?.key ?? null
  );
}

export function toScholarshipTypeKey(value: string): ScholarshipTypeKey {
  return getScholarshipTypeKey(value) ?? "partial_a";
=======
export function toScholarshipTypeKey(value: string): ScholarshipTypeKey {
  const normalized = value.trim().toLowerCase();
  if (normalized === "fully" || normalized.includes("fully")) return "fully";
  if (normalized === "partial_b" || normalized.includes("partial funded b")) return "partial_b";
  return "partial_a";
>>>>>>> origin/production
}

export function toScholarshipCategoryKey(value: string): ScholarshipCategoryKey {
  const normalized = value.trim().toLowerCase();
<<<<<<< HEAD
  return (
    SCHOLARSHIP_CATEGORY_OPTIONS.find(
      (option) =>
        option.key === normalized || option.label.toLowerCase() === normalized,
    )?.key ?? "individual"
  );
}

export function calculateDiscountedPrice(originalPrice: number, discount: number): number {
  const safeOriginal = Number.isFinite(originalPrice) && originalPrice > 0 ? originalPrice : 0;
  const safeDiscount = Number.isFinite(discount) ? Math.min(100, Math.max(0, discount)) : 0;
  return Math.max(0, Math.round(safeOriginal - (safeOriginal * safeDiscount) / 100));
=======
  if (normalized === "corporate" || normalized.includes("corporate")) return "corporate";
  if (normalized === "student" || normalized.includes("student")) return "student";
  if (normalized === "retired" || normalized.includes("retired")) return "retired";
  return "individual";
>>>>>>> origin/production
}

export function formatRupiah(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "GRATIS";
  return `Rp ${Math.round(amount).toLocaleString("id-ID")}`;
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return "—";
  const parsed = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateRange(
  startDate: string | null | undefined,
  endDate: string | null | undefined,
): string {
  const start = formatShortDate(startDate);
<<<<<<< HEAD
  return endDate ? `${start} - ${formatShortDate(endDate)}` : start;
=======
  if (!endDate) return start;
  const end = formatShortDate(endDate);
  return `${start} - ${end}`;
}

export function calculateDiscountedPrice(originalPrice: number, discount: number): number {
  const safeOriginal = Number.isFinite(originalPrice) && originalPrice > 0 ? originalPrice : 0;
  const safeDiscount = Number.isFinite(discount) ? Math.min(100, Math.max(0, discount)) : 0;
  return Math.max(0, Math.round(safeOriginal - (safeOriginal * safeDiscount) / 100));
>>>>>>> origin/production
}

export async function getScholarships(): Promise<Scholarship[]> {
  const response = await axiosInstance.get<unknown>("/api/scholarships/");
  if (Array.isArray(response.data)) {
    return response.data as Scholarship[];
  }
  const wrapped = response.data as { data?: unknown } | null;
  if (wrapped && Array.isArray(wrapped.data)) {
    return wrapped.data as Scholarship[];
  }
  throw new Error("Respons daftar beasiswa tidak sesuai format.");
}

<<<<<<< HEAD
export async function createScholarship(
  payload: CreateScholarshipPayload,
): Promise<Scholarship> {
=======
export async function createScholarship(payload: CreateScholarshipPayload): Promise<Scholarship> {
>>>>>>> origin/production
  const response = await axiosInstance.post<{ data: Scholarship }>(
    "/api/scholarships/create",
    payload,
  );
  if (!response.data?.data) {
    throw new Error("Respons pembuatan beasiswa tidak sesuai format.");
  }
  return response.data.data;
}

export async function updateScholarship(
  id: number,
  payload: UpdateScholarshipPayload,
): Promise<Scholarship> {
  const response = await axiosInstance.put<{ data: Scholarship }>(
    `/api/scholarships/update/${id}`,
    payload,
  );
  if (!response.data?.data) {
    throw new Error("Respons pembaruan beasiswa tidak sesuai format.");
  }
  return response.data.data;
}

export async function deleteScholarship(id: number): Promise<void> {
  await axiosInstance.delete(`/api/scholarships/${id}`);
}
