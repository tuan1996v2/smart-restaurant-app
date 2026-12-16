import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiResponse,
  CategoryRequest,
  CategoryResponse,
  CreateStaffRequest,
  DailyRevenueResponse,
  FloorRequest,
  FloorResponse,
  MenuItemRequest,
  MenuItemResponse,
  MenuItemStatus,
  PageResponse,
  RevenueByMethodResponse,
  Role,
  RoleResponse,
  TopMenuItemResponse,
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

  getDailyRevenueReport: async (
    fromDate?: string,
    toDate?: string,
  ): Promise<DailyRevenueResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<DailyRevenueResponse[]>>(
      ENDPOINTS.PAYMENTS.REPORT_DAILY,
      {
        params: {
          ...(fromDate ? { fromDate } : {}),
          ...(toDate ? { toDate } : {}),
        },
      },
    );
    return unwrapApiResponse(data);
  },

  getTopSellingItems: async (limit = 10): Promise<TopMenuItemResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<TopMenuItemResponse[]>>(
      ENDPOINTS.PAYMENTS.REPORT_TOP_ITEMS,
      {
        params: { limit },
      },
    );
    return unwrapApiResponse(data);
  },

  createMenuItem: async (payload: MenuItemRequest): Promise<MenuItemResponse> => {
    const { data } = await apiClient.post<ApiResponse<MenuItemResponse>>(
      ENDPOINTS.MENU.BASE,
      payload,
    );
    return unwrapApiResponse(data);
  },

  updateMenuItem: async (id: number, payload: MenuItemRequest): Promise<MenuItemResponse> => {
    const { data } = await apiClient.put<ApiResponse<MenuItemResponse>>(
      ENDPOINTS.MENU.DETAIL(id),
      payload,
    );
    return unwrapApiResponse(data);
  },

  updateMenuItemStatus: async (id: number, status: MenuItemStatus): Promise<MenuItemResponse> => {
    const { data } = await apiClient.patch<ApiResponse<MenuItemResponse>>(
      ENDPOINTS.MENU.STATUS(id),
      null,
      {
        params: { status },
      },
    );
    return unwrapApiResponse(data);
  },

  deleteMenuItem: async (id: number): Promise<void> => {
    const { data } = await apiClient.delete<ApiResponse<null>>(ENDPOINTS.MENU.DETAIL(id));
    unwrapApiResponse(data);
  },

  createCategory: async (payload: CategoryRequest): Promise<CategoryResponse> => {
    const { data } = await apiClient.post<ApiResponse<CategoryResponse>>(
      ENDPOINTS.MENU.CATEGORIES,
      payload,
    );
    return unwrapApiResponse(data);
  },

  updateCategory: async (id: number, payload: CategoryRequest): Promise<CategoryResponse> => {
    const { data } = await apiClient.put<ApiResponse<CategoryResponse>>(
      ENDPOINTS.MENU.CATEGORY_BY_ID(id),
      payload,
    );
    return unwrapApiResponse(data);
  },

  deleteCategory: async (id: number): Promise<void> => {
    const { data } = await apiClient.delete<ApiResponse<null>>(ENDPOINTS.MENU.CATEGORY_BY_ID(id));
    unwrapApiResponse(data);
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
