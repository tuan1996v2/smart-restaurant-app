import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiResponse,
  BatchKitchenStatusRequest,
  KitchenBatchResponse,
  KitchenItemStatus,
  KitchenQueueItemResponse,
  OrderItemResponse,
  OrderResponse,
  PageResponse,
} from '@/api/types';

export const kitchenApi = {
  getOpenOrders: async (page = 0, size = 20): Promise<PageResponse<OrderResponse>> => {
    const { data } = await apiClient.get<ApiResponse<PageResponse<OrderResponse>>>(
      ENDPOINTS.ORDERS.BASE,
      {
        params: { status: 'OPEN', page, size },
      },
    );
    return unwrapApiResponse(data);
  },

  getOrderDetail: async (orderId: number): Promise<OrderResponse> => {
    const { data } = await apiClient.get<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.DETAIL(orderId),
    );
    return unwrapApiResponse(data);
  },

  getQueue: async (status?: KitchenItemStatus): Promise<KitchenQueueItemResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<KitchenQueueItemResponse[]>>(
      ENDPOINTS.KITCHEN.QUEUE,
      {
        params: status ? { status } : undefined,
      },
    );
    return unwrapApiResponse(data);
  },

  getBatches: async (status?: KitchenItemStatus): Promise<KitchenBatchResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<KitchenBatchResponse[]>>(
      ENDPOINTS.KITCHEN.BATCHES,
      {
        params: status ? { status } : undefined,
      },
    );
    return unwrapApiResponse(data);
  },

  updateItemStatus: async (
    itemId: number,
    status: KitchenItemStatus,
  ): Promise<OrderItemResponse> => {
    const { data } = await apiClient.patch<ApiResponse<OrderItemResponse>>(
      ENDPOINTS.KITCHEN.UPDATE_ITEM_STATUS(itemId),
      null,
      {
        params: { status },
      },
    );
    return unwrapApiResponse(data);
  },

  updateBatchStatus: async (
    orderItemIds: number[],
    status: KitchenItemStatus,
  ): Promise<OrderItemResponse[]> => {
    const payload: BatchKitchenStatusRequest = { orderItemIds, status };
    const { data } = await apiClient.patch<ApiResponse<OrderItemResponse[]>>(
      ENDPOINTS.KITCHEN.UPDATE_BATCH_STATUS,
      payload,
    );
    return unwrapApiResponse(data);
  },
};
