import axiosInstance from "@/lib/axios";

export type SpecializationProgram = {
  id: number;
  name: string;
  description: string;
  code: string;
  program_category: "SPECIALIZATION";
  is_scholarship: false;
  acronym_title: string | null;
  slug: string | null;
  price: number | null;
};

export type SpecializationRegistration = {
  id: number;
  participant_code: string;
  payment_status: "Pending" | "Partial" | "Paid" | "Cancelled";
  due_date: string | null;
  specialization: SpecializationProgram | null;
  payments: Record<string, string>;
  created_at: string | null;
};

export async function getSpecializations(): Promise<SpecializationProgram[]> {
  const response = await axiosInstance.get<{ data: SpecializationProgram[] }>("/api/specializations/");
  return response.data.data || [];
}

export async function getSpecializationPrice(specializationId: number): Promise<number | null> {
  const response = await axiosInstance.get<{ data: { price: number | null } }>(
    `/api/specializations/${specializationId}/price`,
  );
  return response.data.data.price;
}

export async function saveSpecializationPrice(specializationId: number, price: number): Promise<void> {
  await axiosInstance.put(`/api/specializations/${specializationId}/price`, { price });
}

export async function deleteSpecializationPrice(specializationId: number): Promise<void> {
  await axiosInstance.delete(`/api/specializations/${specializationId}/price`);
}

export async function registerSpecialization(payload: {
  specialization_id: number;
  name: string;
  email: string;
  phone: string;
}) {
  const response = await axiosInstance.post<{
    data: {
      id: number;
      participant_code: string;
      payment_status: string;
      price: number;
      specialization: SpecializationProgram;
      due_date: string;
    };
  }>("/api/specializations/register", payload);
  return response.data.data;
}

export async function getSpecializationRegistrations(): Promise<SpecializationRegistration[]> {
  const response = await axiosInstance.get<{ data: SpecializationRegistration[] }>(
    "/api/specializations/registrations",
  );
  return response.data.data || [];
}

export async function markSpecializationPaid(registrationId: number): Promise<void> {
  await axiosInstance.post(`/api/specializations/registrations/${registrationId}/pay`);
}
