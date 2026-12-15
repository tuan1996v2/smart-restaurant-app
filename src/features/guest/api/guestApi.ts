import type { AxiosRequestConfig } from 'axios';
import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiResponse,
  CategoryResponse,
  CreateOrderItemRequest,
  CreateOrderRequest,
  MenuItemResponse,
  MenuSearchParams,
  OrderResponse,
  PageResponse,
  TableResponse,
  TableSearchParams,
} from '@/api/types';
import { useAuthStore } from '@/store/useAuthStore';

type PublicRequestConfig = AxiosRequestConfig & { skipAuth?: boolean };

const PUBLIC_CONFIG: PublicRequestConfig = { skipAuth: true };

export const guestApi = {
  searchTables: async (params: TableSearchParams = {}): Promise<PageResponse<TableResponse>> => {
    const { data } = await apiClient.get<ApiResponse<PageResponse<TableResponse>>>(
      ENDPOINTS.TABLES.SEARCH,
      {
        ...PUBLIC_CONFIG,
        params: {
          page: params.page ?? 0,
          size: params.size ?? 20,
          ...(params.keyword ? { keyword: params.keyword } : {}),
          ...(params.area ? { area: params.area } : {}),
          ...(params.minCapacity ? { minCapacity: params.minCapacity } : {}),
          ...(params.status ? { status: params.status } : {}),
        },
      },
    );
    return unwrapApiResponse(data);
  },

  getCategories: async (): Promise<CategoryResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<CategoryResponse[]>>(
      ENDPOINTS.MENU.CATEGORIES,
      PUBLIC_CONFIG,
    );
    return unwrapApiResponse(data);
  },

  searchMenuItems: async (
    params: MenuSearchParams = {},
  ): Promise<PageResponse<MenuItemResponse>> => {
    const role = useAuthStore.getState().user?.role;
    const canUseSearchEndpoint = role === 'CASHIER' || role === 'ADMIN';

    if (canUseSearchEndpoint) {
      const { data } = await apiClient.get<ApiResponse<PageResponse<MenuItemResponse>>>(
        ENDPOINTS.MENU.SEARCH,
        {
          params: {
            page: params.page ?? 0,
            size: params.size ?? 20,
            ...(params.keyword ? { keyword: params.keyword } : {}),
            ...(params.categoryId ? { categoryId: params.categoryId } : {}),
            ...(params.status ? { status: params.status } : {}),
          },
        },
      );
      return unwrapApiResponse(data);
    }

    const endpoint = params.categoryId ? ENDPOINTS.MENU.BY_CATEGORY : ENDPOINTS.MENU.LIST;
    const { data } = await apiClient.get<ApiResponse<PageResponse<MenuItemResponse>>>(endpoint, {
      ...PUBLIC_CONFIG,
      params: {
        page: params.page ?? 0,
        size: params.size ?? 20,
        ...(params.categoryId ? { categoryId: params.categoryId } : {}),
      },
    });
    const pageData = unwrapApiResponse(data);
    const trimmedKeyword = params.keyword?.trim().toLowerCase();
    if (!trimmedKeyword) {
      return pageData;
    }

    const filtered = pageData.content.filter(
      item =>
        item.name.toLowerCase().includes(trimmedKeyword) ||
        item.code.toLowerCase().includes(trimmedKeyword) ||
        (item.description ?? '').toLowerCase().includes(trimmedKeyword),
    );
    return {
      ...pageData,
      content: filtered,
      totalElements: filtered.length,
    };
  },

  createOrder: async (payload: CreateOrderRequest): Promise<OrderResponse> => {
    const { data } = await apiClient.post<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.BASE,
      payload,
      PUBLIC_CONFIG,
    );
    return unwrapApiResponse(data);
  },

  addItemToOrder: async (
    orderId: number,
    payload: CreateOrderItemRequest,
  ): Promise<OrderResponse> => {
    const { data } = await apiClient.post<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.ADD_ITEM(orderId),
      payload,
      PUBLIC_CONFIG,
    );
    return unwrapApiResponse(data);
  },

  getOrderDetail: async (orderId: number): Promise<OrderResponse> => {
    const { data } = await apiClient.get<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.DETAIL(orderId),
      PUBLIC_CONFIG,
    );
    return unwrapApiResponse(data);
  },

  findOpenOrderByTable: async (tableId: number): Promise<OrderResponse | null> => {
    const { data } = await apiClient.get<ApiResponse<PageResponse<OrderResponse>>>(
      ENDPOINTS.ORDERS.BASE,
      {
        params: { tableId, status: 'OPEN', page: 0, size: 1 },
      },
    );
    const page = unwrapApiResponse(data);
    return page.content[0] ?? null;
  },
};
