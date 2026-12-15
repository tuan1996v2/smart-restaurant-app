import type { AxiosRequestConfig } from 'axios';
import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiResponse,
  AuthResponse,
  ChangePasswordRequest,
  LoginRequest,
  RegisterRequest,
  UpdateProfileRequest,
  UserResponse,
} from '@/api/types';

export type PublicRequestConfig = AxiosRequestConfig & { skipAuth?: boolean };

export const authApi = {
  login: async (payload: LoginRequest): Promise<AuthResponse> => {
    const config: PublicRequestConfig = { skipAuth: true };
    const { data } = await apiClient.post<ApiResponse<AuthResponse>>(
      ENDPOINTS.AUTH.LOGIN,
      payload,
      config,
    );
    return unwrapApiResponse(data);
  },

  register: async (payload: RegisterRequest): Promise<AuthResponse> => {
    const config: PublicRequestConfig = { skipAuth: true };
    const { data } = await apiClient.post<ApiResponse<AuthResponse>>(
      ENDPOINTS.AUTH.REGISTER,
      payload,
      config,
    );
    return unwrapApiResponse(data);
  },

  getMyProfile: async (): Promise<UserResponse> => {
    const { data } = await apiClient.get<ApiResponse<UserResponse>>(ENDPOINTS.USERS.ME);
    return unwrapApiResponse(data);
  },

  updateMyProfile: async (payload: UpdateProfileRequest): Promise<UserResponse> => {
    const { data } = await apiClient.put<ApiResponse<UserResponse>>(ENDPOINTS.USERS.ME, payload);
    return unwrapApiResponse(data);
  },

  changeMyPassword: async (payload: ChangePasswordRequest): Promise<void> => {
    const { data } = await apiClient.patch<ApiResponse<null>>(ENDPOINTS.USERS.MY_PASSWORD, payload);
    unwrapApiResponse(data);
  },
};
