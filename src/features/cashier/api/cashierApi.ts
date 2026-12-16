import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  ApiResponse,
  CheckoutRequest,
  OrderResponse,
  PageResponse,
  PaymentResponse,
  PaymentSearchParams,
  VietQrResponse,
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

  cancelOrder: async (orderId: number): Promise<OrderResponse> => {
    const { data } = await apiClient.post<ApiResponse<OrderResponse>>(
      ENDPOINTS.ORDERS.CANCEL(orderId),
    );
    return unwrapApiResponse(data);
  },
};
