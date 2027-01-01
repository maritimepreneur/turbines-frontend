import axiosInstance from "@/lib/axios";

export type EmployeeStatus = "ACTIVE" | "LEAVE" | "RESIGNED" | "TERMINATED";
export type EmployeeAccountRole = "EMPLOYEE" | "FINANCE";
export type EmployeeGender = "MALE" | "FEMALE";

export interface Employee {
  id: number;
  full_name: string;
  nickname: string;
  employee_code: string;
  email: string;
  division: string;
  role: string;
  employment_status: EmployeeStatus;
  birth_place?: string;
  birth_date?: string;
  gender?: EmployeeGender | null;
  religion?: string;
  blood_type?: string;
  nationality?: string;
  marital_status?: string;
  ktp?: string;
  driving_license?: string;
  npwp?: string;
  phone?: string;
  whatsapp?: string;
  handphone?: string;
  residence_address?: string;
  permanent_address?: string;
  img_url?: string;
  signature_img_url?: string;
  signature_scale?: number;
  user_id?: number;
}

export interface EmployeeProvisionPayload {
  full_name: string;
  nickname: string;
  residence_address: string;
  permanent_address: string;
  birth_place: string;
  birth_date: string;
  gender: EmployeeGender;
  religion: string;
  blood_type: string;
  nationality: string;
  ktp: string;
  phone: string;
  whatsapp: string;
  email: string;
  handphone: string;
  division: string;
  role: string;
  account_role: EmployeeAccountRole;
  password: string;
  custom_role_id?: number;
}

interface ApiResponse<T> {
  code?: number;
  message?: string;
  data?: T;
}

export const employeeService = {
  async getCustomRoles(): Promise<{ id: number; name: string; is_active: boolean }[]> {
    const response = await axiosInstance.get<ApiResponse<
      { id: number; name: string; is_active: boolean }[]
    >>("/api/roles");
    return response.data.data || [];
  },
  async getEmployees(): Promise<Employee[]> {
    const response = await axiosInstance.get<ApiResponse<Employee[]> | Employee[]>(
      "/api/employees/",
    );
    const employees = Array.isArray(response.data)
      ? response.data
      : response.data.data;

    if (!Array.isArray(employees)) {
      throw new Error(
        !Array.isArray(response.data)
          ? response.data.message || "Invalid employee list response"
          : "Invalid employee list response",
      );
    }

    return employees;
  },

  async provisionEmployee(payload: EmployeeProvisionPayload): Promise<Employee> {
    const response = await axiosInstance.post<ApiResponse<Employee>>(
      "/api/employees/provision",
      payload,
    );

    if (!response.data.data) {
      throw new Error(response.data.message || "Employee account creation failed");
    }

    return response.data.data;
  },

  async updateStatus(
    employeeId: number,
    employmentStatus: EmployeeStatus,
  ): Promise<Employee> {
    const response = await axiosInstance.patch<ApiResponse<Employee>>(
      `/api/employees/${employeeId}/status`,
      { employment_status: employmentStatus },
    );

    if (!response.data.data) {
      throw new Error(response.data.message || "Employee status update failed");
    }

    return response.data.data;
  },

  async deleteEmployee(employeeId: number): Promise<void> {
    await axiosInstance.delete(`/api/employees/${employeeId}`);
  },
};
