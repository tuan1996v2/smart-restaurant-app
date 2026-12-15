import type { AxiosRequestConfig } from 'axios';
import apiClient from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type { AuthUser } from '@/store/useAuthStore';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

type PublicRequestConfig = AxiosRequestConfig & { skipAuth?: boolean };

export const authApi = {
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    const config: PublicRequestConfig = { skipAuth: true };
    const { data } = await apiClient.post<LoginResponse>(ENDPOINTS.AUTH.LOGIN, payload, config);
    return data;
  },

  getProfile: async (): Promise<AuthUser> => {
    const { data } = await apiClient.get<AuthUser>(ENDPOINTS.USER.PROFILE);
    return data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post(ENDPOINTS.AUTH.LOGOUT);
  },
};
