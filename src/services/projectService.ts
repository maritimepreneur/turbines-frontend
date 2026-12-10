import axiosInstance from "@/lib/axios";

export interface Project {
  id: number;
  name: string;
  code: string;
  location: string;
  type: string;
  duration: string;
  start_date: string;
  start_time: string | null;
  end_date: string | null;
  end_time: string | null;
  client_name: string | null;
  payment_type: string;
  description: string;
  current_stages: string;
  partner_name?: string | null;
  partner_id: number | null;
  meta?: {
    created_at: string | null;
    updated_at: string | null;
  };
}

export interface ProjectPayload {
  name: string;
  location: string;
  type: string;
  duration: string;
  start_date: string;
  start_time: string;
  end_date: string | null;
  end_time: string | null;
  client_name: string;
  payment_type: string;
  description: string;
  current_stages: string;
  partner_id: number | null;
}

interface ProjectListResponse {
  code: number;
  message: string;
  data: {
    list: Project[];
    pagination: {
      current_page: number;
      page_size: number;
      total_pages: number;
      total_items: number;
    };
  };
}

interface ProjectArrayResponse {
  code: number;
  message: string;
  data: Project[];
}

export const projectService = {
  async getAllProjects(): Promise<Project[]> {
    const response = await axiosInstance.get<ProjectArrayResponse>(
      "/api/projects/",
    );
    if (response.data.code !== 200) {
      throw new Error(response.data.message || "Failed to load projects");
    }
    return response.data.data;
  },

  async getProjects(
    params: {
      page_number: number;
      page_size: number;
      search?: string;
      current_stages?: string;
      sort_by: string;
      sort_order: "ASC" | "DESC";
    },
    signal?: AbortSignal,
  ): Promise<ProjectListResponse> {
    const response = await axiosInstance.post<ProjectListResponse>(
      "/api/projects/",
      params,
      { signal },
    );

    if (response.data.code !== 200) {
      throw new Error(response.data.message || "Failed to load projects");
    }

    return response.data;
  },

  async createProject(payload: ProjectPayload): Promise<void> {
    const response = await axiosInstance.post("/api/projects/create", payload);
    if (response.status < 200 || response.status >= 300) {
      throw new Error(response.data.message || "Failed to create project");
    }
  },

  async updateProject(id: number, payload: ProjectPayload): Promise<void> {
    const response = await axiosInstance.put(`/api/projects/${id}`, payload);
    if (response.status < 200 || response.status >= 300) {
      throw new Error(response.data.message || "Failed to update project");
    }
  },

  async deleteProject(id: number): Promise<void> {
    await axiosInstance.delete(`/api/projects/${id}`);
  },
};
