import axiosInstance from "@/lib/axios";

export type TeamStatus = "Active" | "Deployed" | "Standby";

export interface TeamMember {
  id: number;
  employee_id: number | null;
  employee_name: string;
  employee_nickname: string | null;
  employee_code: string | null;
  role_title: string;
}

export interface Team {
  id: number;
  code: string;
  name: string;
  division: string;
  status: TeamStatus;
  project_id: number | null;
  project_name: string | null;
  team_lead_employee_id: number | null;
  team_lead_name: string | null;
  member_count: number;
  members: TeamMember[];
  meta?: {
    created_at: string | null;
    updated_at: string | null;
  };
}

export interface TeamPayload {
  name: string;
  division: string;
  status: TeamStatus;
  project_id: number | null;
  team_lead_name: string;
  members: {
    employee_name: string;
    role_title: string;
  }[];
}

export interface TeamOptions {
  projects: {
    id: number;
    name: string;
  }[];
  statuses: TeamStatus[];
}

interface TeamListResponse {
  code: number;
  message: string;
  data: Team[];
}

interface TeamOptionsResponse {
  code: number;
  message: string;
  data: TeamOptions;
}

export const teamService = {
  async getTeams(): Promise<Team[]> {
    const response = await axiosInstance.get<TeamListResponse>("/api/teams/");
    if (response.data.code !== 200) {
      throw new Error(response.data.message || "Failed to load teams");
    }
    return response.data.data;
  },

  async getOptions(): Promise<TeamOptions> {
    const response = await axiosInstance.get<TeamOptionsResponse>(
      "/api/teams/options",
    );
    if (response.data.code !== 200) {
      throw new Error(response.data.message || "Failed to load team options");
    }
    return response.data.data;
  },

  async createTeam(payload: TeamPayload): Promise<void> {
    await axiosInstance.post("/api/teams/create", payload);
  },

  async updateTeam(id: number, payload: TeamPayload): Promise<void> {
    await axiosInstance.put(`/api/teams/${id}`, payload);
  },

  async deleteTeam(id: number): Promise<void> {
    await axiosInstance.delete(`/api/teams/${id}`);
  },
};
