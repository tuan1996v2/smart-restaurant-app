import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiResponse,
  KitchenItemStatus,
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
};
