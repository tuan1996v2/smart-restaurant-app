import apiClient, { unwrapApiResponse } from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import type {
  AdjustStockRequest,
  ApiResponse,
  IngredientRequest,
  IngredientResponse,
} from '@/api/types';

export const inventoryApi = {
  getAll: async (): Promise<IngredientResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<IngredientResponse[]>>(
      ENDPOINTS.INVENTORY.BASE,
    );
    return unwrapApiResponse(data);
  },

  getLowStock: async (): Promise<IngredientResponse[]> => {
    const { data } = await apiClient.get<ApiResponse<IngredientResponse[]>>(
      ENDPOINTS.INVENTORY.LOW_STOCK,
    );
    return unwrapApiResponse(data);
  },

  create: async (payload: IngredientRequest): Promise<IngredientResponse> => {
    const { data } = await apiClient.post<ApiResponse<IngredientResponse>>(
      ENDPOINTS.INVENTORY.BASE,
      payload,
    );
    return unwrapApiResponse(data);
  },

  update: async (id: number, payload: IngredientRequest): Promise<IngredientResponse> => {
    const { data } = await apiClient.put<ApiResponse<IngredientResponse>>(
      ENDPOINTS.INVENTORY.BY_ID(id),
      payload,
    );
    return unwrapApiResponse(data);
  },

  adjust: async (id: number, payload: AdjustStockRequest): Promise<IngredientResponse> => {
    const { data } = await apiClient.post<ApiResponse<IngredientResponse>>(
      ENDPOINTS.INVENTORY.ADJUST(id),
      payload,
    );
    return unwrapApiResponse(data);
  },

  delete: async (id: number): Promise<void> => {
    const { data } = await apiClient.delete<ApiResponse<null>>(ENDPOINTS.INVENTORY.BY_ID(id));
    unwrapApiResponse(data);
  },
};
