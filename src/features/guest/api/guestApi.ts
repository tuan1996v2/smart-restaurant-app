import type { AxiosRequestConfig } from 'axios';
import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiResponse,
  BindTableDeviceRequest,
  CategoryResponse,
  CreateOrderItemRequest,
  CreateOrderRequest,
  CreateTableRequest,
  FloorResponse,
  MenuItemResponse,
  MenuSearchParams,
  OrderResponse,
  PageResponse,
  TableDeviceBindingResponse,
  TableDeviceLogResponse,
  TableResponse,
  TableSearchParams,
  TableStatus,
  TransferTableRequest,
  VietQrResponse,
} from '@/api/types';

type PublicConfig = AxiosRequestConfig & { skipAuth?: boolean };
const PUBLIC_CONFIG: PublicConfig = { skipAuth: true };

export const guestApi = {
  searchTables: async (params: TableSearchParams = {}): Promise<PageResponse<TableResponse>> => {
    const { data } = await apiClient.get<ApiResponse<PageResponse<TableResponse>>>(
      ENDPOINTS.TABLES.SEARCH,
      {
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

  getTableById: async (tableId: number): Promise<TableResponse> => {
    const { data } = await apiClient.get<ApiResponse<TableResponse>>(
      ENDPOINTS.TABLES.DETAIL(tableId),
    );
    return unwrapApiResponse(data);
  },

  getFloors: async (): Promise<FloorResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<FloorResponse[]>>(ENDPOINTS.FLOORS.BASE);
    return unwrapApiResponse(data);
  },

  createTable: async (payload: CreateTableRequest): Promise<TableResponse> => {
    const { data } = await apiClient.post<ApiResponse<TableResponse>>(
      ENDPOINTS.TABLES.CREATE,
      payload,
    );
    return unwrapApiResponse(data);
  },

  updateTable: async (tableId: number, payload: CreateTableRequest): Promise<TableResponse> => {
    const { data } = await apiClient.put<ApiResponse<TableResponse>>(
      ENDPOINTS.TABLES.BY_ID(tableId),
      payload,
    );
    return unwrapApiResponse(data);
  },

  deleteTable: async (tableId: number): Promise<void> => {
    const { data } = await apiClient.delete<ApiResponse<null>>(ENDPOINTS.TABLES.BY_ID(tableId));
    unwrapApiResponse(data);
  },

  transferTable: async (fromTableId: number, toTableId: number): Promise<TableResponse> => {
    const payload: TransferTableRequest = { toTableId };
    const { data } = await apiClient.post<ApiResponse<TableResponse>>(
      ENDPOINTS.TABLES.TRANSFER(fromTableId),
      payload,
    );
    return unwrapApiResponse(data);
  },

  bindDevice: async (payload: BindTableDeviceRequest): Promise<TableDeviceBindingResponse> => {
    const { data } = await apiClient.post<ApiResponse<TableDeviceBindingResponse>>(
      ENDPOINTS.TABLES.BIND_DEVICE,
      payload,
      PUBLIC_CONFIG,
    );
    return unwrapApiResponse(data);
  },

  unbindDevice: async (tableId: number, reason?: string): Promise<TableResponse> => {
    const { data } = await apiClient.delete<ApiResponse<TableResponse>>(
      ENDPOINTS.TABLES.UNBIND_DEVICE(tableId),
      {
        params: reason?.trim() ? { reason: reason.trim() } : undefined,
      },
    );
    return unwrapApiResponse(data);
  },

  getDeviceLogs: async (tableId?: number): Promise<TableDeviceLogResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<TableDeviceLogResponse[]>>(
      ENDPOINTS.TABLES.DEVICE_LOGS,
      {
        params: tableId ? { tableId } : undefined,
      },
    );
    return unwrapApiResponse(data);
  },

  updateTableStatus: async (tableId: number, status: TableStatus): Promise<TableResponse> => {
    const { data } = await apiClient.patch<ApiResponse<TableResponse>>(
      ENDPOINTS.TABLES.UPDATE_STATUS(tableId),
      { status },
    );
    return unwrapApiResponse(data);
  },

  getCategories: async (): Promise<CategoryResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<CategoryResponse[]>>(
      ENDPOINTS.MENU.CATEGORIES,
    );
    return unwrapApiResponse(data);
  },

  searchMenuItems: async (
    params: MenuSearchParams = {},
  ): Promise<PageResponse<MenuItemResponse>> => {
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
  },

  createOrder: async (payload: CreateOrderRequest): Promise<OrderResponse> => {
    const { data } = await apiClient.post<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.BASE,
      payload,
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
    );
    return unwrapApiResponse(data);
  },

  getOrderDetail: async (orderId: number): Promise<OrderResponse> => {
    const { data } = await apiClient.get<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.DETAIL(orderId),
    );
    return unwrapApiResponse(data);
  },

  requestPayment: async (orderId: number): Promise<OrderResponse> => {
    const { data } = await apiClient.post<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.REQUEST_PAYMENT(orderId),
    );
    return unwrapApiResponse(data);
  },

  cancelOrderItem: async (orderId: number, itemId: number): Promise<OrderResponse> => {
    const { data } = await apiClient.delete<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.CANCEL_ITEM(orderId, itemId),
    );
    return unwrapApiResponse(data);
  },

  cancelOrder: async (orderId: number): Promise<OrderResponse> => {
    const { data } = await apiClient.post<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.CANCEL(orderId),
    );
    return unwrapApiResponse(data);
  },

  getVietQr: async (
    orderId: number,
    vatPercent = 0,
    discountAmount = 0,
  ): Promise<VietQrResponse> => {
    const { data } = await apiClient.get<ApiResponse<VietQrResponse>>(
      ENDPOINTS.PAYMENTS.VIETQR(orderId),
      {
        params: { vatPercent, discountAmount },
      },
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
