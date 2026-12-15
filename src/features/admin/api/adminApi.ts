import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiResponse,
  CreateStaffRequest,
  FloorRequest,
  FloorResponse,
  PageResponse,
  RevenueByMethodResponse,
  Role,
  RoleResponse,
  UpdateProfileRequest,
  UserResponse,
  UserSearchParams,
} from '@/api/types';

export const adminApi = {
  getRevenueReport: async (): Promise<RevenueByMethodResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<RevenueByMethodResponse[]>>(
      ENDPOINTS.PAYMENTS.REPORT,
    );
    return unwrapApiResponse(data);
  },

  searchUsers: async (params: UserSearchParams = {}): Promise<PageResponse<UserResponse>> => {
    const { data } = await apiClient.get<ApiResponse<PageResponse<UserResponse>>>(
      ENDPOINTS.USERS.SEARCH,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 20,
          ...(params.keyword ? { keyword: params.keyword } : {}),
          ...(params.role ? { role: params.role } : {}),
          ...(params.active !== undefined ? { active: params.active } : {}),
        },
      },
    );
    return unwrapApiResponse(data);
  },

  getRoles: async (): Promise<RoleResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<RoleResponse[]>>(ENDPOINTS.USERS.ROLES);
    return unwrapApiResponse(data);
  },

  createUser: async (payload: CreateStaffRequest): Promise<UserResponse> => {
    const { data } = await apiClient.post<ApiResponse<UserResponse>>(
      ENDPOINTS.USERS.CREATE,
      payload,
    );
    return unwrapApiResponse(data);
  },

  updateUserRole: async (userId: number, role: Role): Promise<UserResponse> => {
    const { data } = await apiClient.patch<ApiResponse<UserResponse>>(
      ENDPOINTS.USERS.UPDATE_ROLE(userId),
      null,
      {
        params: { role },
      },
    );
    return unwrapApiResponse(data);
  },

  updateUserProfile: async (
    userId: number,
    payload: UpdateProfileRequest,
  ): Promise<UserResponse> => {
    const { data } = await apiClient.put<ApiResponse<UserResponse>>(
      ENDPOINTS.USERS.BY_ID(userId),
      payload,
    );
    return unwrapApiResponse(data);
  },

  deleteUser: async (userId: number): Promise<void> => {
    const { data } = await apiClient.delete<ApiResponse<null>>(ENDPOINTS.USERS.BY_ID(userId));
    unwrapApiResponse(data);
  },

  resetStaffCode: async (userId: number): Promise<UserResponse> => {
    const { data } = await apiClient.patch<ApiResponse<UserResponse>>(
      ENDPOINTS.USERS.RESET_STAFF_CODE(userId),
    );
    return unwrapApiResponse(data);
  },

  getFloors: async (): Promise<FloorResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<FloorResponse[]>>(ENDPOINTS.FLOORS.BASE);
    return unwrapApiResponse(data);
  },

  createFloor: async (payload: FloorRequest): Promise<FloorResponse> => {
    const { data } = await apiClient.post<ApiResponse<FloorResponse>>(
      ENDPOINTS.FLOORS.BASE,
      payload,
    );
    return unwrapApiResponse(data);
  },

  updateFloor: async (floorId: number, payload: FloorRequest): Promise<FloorResponse> => {
    const { data } = await apiClient.put<ApiResponse<FloorResponse>>(
      ENDPOINTS.FLOORS.BY_ID(floorId),
      payload,
    );
    return unwrapApiResponse(data);
  },

  deleteFloor: async (floorId: number): Promise<void> => {
    const { data } = await apiClient.delete<ApiResponse<null>>(ENDPOINTS.FLOORS.BY_ID(floorId));
    unwrapApiResponse(data);
  },
};
