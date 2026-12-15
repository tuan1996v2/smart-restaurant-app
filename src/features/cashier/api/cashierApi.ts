import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiResponse,
  CheckoutRequest,
  OrderResponse,
  PageResponse,
  PaymentResponse,
  PaymentSearchParams,
} from '@/api/types';

export const cashierApi = {
  getOpenOrders: async (page = 0, size = 20): Promise<PageResponse<OrderResponse>> => {
    const { data } = await apiClient.get<ApiResponse<PageResponse<OrderResponse>>>(
      ENDPOINTS.ORDERS.BASE,
      {
        params: { status: 'OPEN', page, size },
      },
    );
    return unwrapApiResponse(data);
  },

  checkout: async (payload: CheckoutRequest): Promise<PaymentResponse> => {
    const { data } = await apiClient.post<ApiResponse<PaymentResponse>>(
      ENDPOINTS.PAYMENTS.CHECKOUT,
      payload,
    );
    return unwrapApiResponse(data);
  },

  searchPayments: async (
    params: PaymentSearchParams = {},
  ): Promise<PageResponse<PaymentResponse>> => {
    const { data } = await apiClient.get<ApiResponse<PageResponse<PaymentResponse>>>(
      ENDPOINTS.PAYMENTS.SEARCH,
      {
        params: {
          page: params.page ?? 0,
          size: params.size ?? 20,
          ...(params.orderId ? { orderId: params.orderId } : {}),
          ...(params.method ? { method: params.method } : {}),
          ...(params.minAmount !== undefined ? { minAmount: params.minAmount } : {}),
          ...(params.maxAmount !== undefined ? { maxAmount: params.maxAmount } : {}),
        },
      },
    );
    return unwrapApiResponse(data);
  },
};
