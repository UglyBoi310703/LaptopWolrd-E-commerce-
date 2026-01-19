import { apiClient } from "./apiClient";

// Helpers để unwrap response theo spec success/data
const unwrap = <T>(res: any): T => (res?.data ?? res);

export interface StoreInfo {
  store_info_id?: number;
  name: string;
  description?: string;
  address?: string;
  email?: string;
  phone?: string;
  social_links?: Record<string, string | undefined>;
  logo_desktop_tablet_public_id?: string;   
  logo_desktop_tablet_url?: string;
  logo_mobile_public_id?: string;
  logo_mobile_url?: string;
  logo_footer_public_id?: string;
  logo_footer_url?: string;
  favicon_url?: string;
  favicon_public_id?: string;
}

export interface PolicyPayload {
  title: string;
  slug: string;
  content: string;
  is_active?: boolean;
  order?: number;
}

export interface PolicyResponse extends PolicyPayload {
  policy_id: number;
  created_at?: string;
  updated_at?: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password?: string;
  from_email: string;
  from_name: string;
  is_active?: boolean;
}

export interface TestSmtpConfigRequest {
  test_email: string;
  smtp_config: SmtpConfig;
}

export interface TestSmtpConfigResponse {
  success: boolean;
  message: string;
}

export const settingsService = {
  // Store info
  getStoreInfo: async (): Promise<StoreInfo> => {
    const res = await apiClient.get<any>("/settings/store-info");
    return unwrap<StoreInfo>(res.data);
  },

  updateStoreInfo: async (data: Partial<StoreInfo>): Promise<StoreInfo> => {
    const res = await apiClient.put<any>("/settings/store-info", data);
    return unwrap<StoreInfo>(res);
  },

  // Policies
  listPolicies: async (is_active?: boolean): Promise<PolicyResponse[]> => {
    const res = await apiClient.get<any>("/settings/policies", { is_active });
    return unwrap<PolicyResponse[]>(res.data);
  },

  getPolicyById: async (id: number): Promise<PolicyResponse> => {
    const res = await apiClient.get<any>(`/settings/policies/${id}`);
    return unwrap<PolicyResponse>(res);
  },

  getPolicyBySlug: async function (slug: string): Promise<PolicyResponse> {
    try {
      // Try the slug endpoint first
      const res = await apiClient.get<any>(`/settings/policies/${slug}`);
      // Response structure: { success, timestamp, data: { success, data: { policy_id, ... } } }
      // Need to unwrap nested structure: res.data.data.data
      const policy = res?.data?.data?.data ?? res?.data?.data ?? res?.data ?? res;
      return policy as PolicyResponse;
    } catch (error) {
      // Fallback: fetch all policies and find by slug
      const policies = await this.listPolicies();
      if (!policies || policies.length === 0) {
        throw new Error("Policy not found");
      }
      const policy = policies.find((p) => p.slug === slug);
      if (!policy) {
        throw new Error("Policy not found");
      }
      return policy;
    }
  },

  createPolicy: async (data: PolicyPayload): Promise<PolicyResponse> => {
    const res = await apiClient.post<any>("/settings/policies", data);
    return unwrap<PolicyResponse>(res);
  },

  updatePolicy: async (
    id: number,
    data: Partial<PolicyPayload>
  ): Promise<PolicyResponse> => {
    const res = await apiClient.patch<any>(`/settings/policies/${id}`, data);
    return unwrap<PolicyResponse>(res);
  },

  togglePolicy: async (id: number, isActive: boolean): Promise<void> => {
    await apiClient.patch(`/settings/policies/${id}/active`, isActive);
  },

  deletePolicy: async (id: number): Promise<void> => {
    await apiClient.delete(`/settings/policies/${id}`);
  },

  // SMTP
  getSmtpConfig: async (): Promise<SmtpConfig> => {
    const res = await apiClient.get<any>("/settings/smtp-config");
    return unwrap<SmtpConfig>(res.data);
  },

  updateSmtpConfig: async (data: Partial<SmtpConfig>): Promise<SmtpConfig> => {
    const res = await apiClient.patch<any>("/settings/smtp-config", data);
    return unwrap<SmtpConfig>(res);
  },

  testSmtpConfig: async (
    payload: {
      test_email: string;
      smtp_config?: Partial<SmtpConfig>;  // Chỉ gửi những field cần thiết, password là optional
    }
  ): Promise<TestSmtpConfigResponse> => {
    const res = await apiClient.post<any>("/settings/smtp-config/test", payload);
    return unwrap<TestSmtpConfigResponse>(res);
  },
};

