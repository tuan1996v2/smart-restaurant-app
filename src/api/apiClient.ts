import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';
import { BASE_URL, IS_DEV } from '@/env';
import { useAuthStore } from '@/store/useAuthStore';
import { useGuestOrderStore } from '@/features/guest/store/useGuestOrderStore';
import { toast } from '@/components/ui/alert/useAlertStore';
import NavigationService from '@/navigation/NavigationService';
import { attachRequestsInspector } from '@/libs/requests-inspector';
import { observability } from '@/libs/observability';
import { ENDPOINTS } from './endpoints';
import type { ApiResponse } from './types';

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  isNetworkError: boolean;

  constructor(params: {
    message: string;
    status: number;
    code?: string;
    details?: unknown;
    isNetworkError?: boolean;
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details;
    this.isNetworkError = Boolean(params.isNetworkError);
  }
}

export const unwrapApiResponse = <T>(payload: ApiResponse<T>): T => {
  if (!payload || typeof payload !== 'object') {
    throw new ApiError({
      message: 'Phản hồi từ máy chủ không hợp lệ.',
      status: 500,
    });
  }
  if (!payload.success) {
    throw new ApiError({
      message: payload.message || 'Yêu cầu thất bại.',
      status: 400,
      details: payload,
    });
  }
  return payload.data;
};

export const normalizeApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const responseData = error.response?.data as
      | { message?: string; code?: string; error?: string }
      | undefined;
    const message =
      responseData?.message || responseData?.error || error.message || 'Đã có lỗi kết nối xảy ra.';

    return new ApiError({
      message,
      status,
      code: responseData?.code ?? error.code,
      details: responseData,
      isNetworkError: !error.response,
    });
  }

  return new ApiError({
    message: error instanceof Error ? error.message : 'Unknown error',
    status: 0,
  });
};

type RefreshTokenResult = {
  accessToken: string;
  refreshToken?: string;
};

type RefreshTokenHandler = (refreshToken: string) => Promise<RefreshTokenResult>;

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  skipAuth?: boolean;
  _obsStartTime?: number;
}

type QueuedRequest = {
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
};

let isRefreshing = false;
let failedQueue: QueuedRequest[] = [];

const flushQueue = (error: unknown, token: string | null) => {
  failedQueue.forEach(item => {
    if (error || !token) {
      item.reject(error);
    } else {
      item.resolve(token);
    }
  });
  failedQueue = [];
};

let customRefreshHandler: RefreshTokenHandler | null = null;

/**
 * Cho phép dự án tùy biến logic gọi API refresh token mà không cần sửa apiClient.ts.
 */
export const setRefreshTokenHandler = (handler: RefreshTokenHandler | null): void => {
  customRefreshHandler = handler;
};

const defaultRefreshHandler: RefreshTokenHandler = async refreshToken => {
  const response = await axios.post<RefreshTokenResult>(
    `${BASE_URL}${ENDPOINTS.AUTH.REFRESH}`,
    { refreshToken },
    { timeout: 15000, headers: { 'Content-Type': 'application/json' } },
  );
  if (!response.data?.accessToken) {
    throw new Error('Refresh token response missing accessToken');
  }
  return response.data;
};

export const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

// Gắn RequestsInspector TRƯỚC các interceptor của app để:
// - Request (Axios chạy LIFO): auth interceptor gắn Authorization trước rồi inspector mới log (cURL đủ token).
// - Response (Axios chạy FIFO): inspector ghi nhận status/body (kể cả lỗi 500) trước khi normalizeApiError biến AxiosError thành ApiError.
if (__DEV__ || IS_DEV) {
  attachRequestsInspector(apiClient);
}

// Request interceptor: tự động đính Authorization: Bearer <token>
apiClient.interceptors.request.use(config => {
  const reqConfig = config as RetryableRequestConfig;
  reqConfig._obsStartTime = Date.now();
  if (reqConfig.skipAuth) {
    return reqConfig;
  }

  const token = useAuthStore.getState().accessToken;
  const headers = AxiosHeaders.from(reqConfig.headers);
  if (token) {
    if (!headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    reqConfig.headers = headers;
  } else {
    const deviceToken = useGuestOrderStore.getState().deviceToken;
    if (deviceToken && !headers.has('X-Device-Token')) {
      headers.set('X-Device-Token', deviceToken);
      reqConfig.headers = headers;
    }
  }

  return reqConfig;
});

const recordApiErrorBreadcrumb = (
  requestConfig: RetryableRequestConfig | undefined,
  error: AxiosError,
) => {
  const status = error.response?.status;
  const method = (requestConfig?.method || 'GET').toUpperCase();
  const url = requestConfig?.url || '';
  const durationMs = requestConfig?._obsStartTime
    ? Date.now() - requestConfig._obsStartTime
    : undefined;
  observability.addBreadcrumb(
    'API',
    `${method} ${url} FAILED (${status ?? 'NETWORK'})`,
    { status: status ?? 0, durationMs, code: error.code },
    'error',
  );
};

// Response interceptor: 401 Refresh Token Queue chống race condition
apiClient.interceptors.response.use(
  response => {
    const reqConfig = response.config as RetryableRequestConfig | undefined;
    const method = (reqConfig?.method || 'GET').toUpperCase();
    const url = reqConfig?.url || '';
    const durationMs = reqConfig?._obsStartTime ? Date.now() - reqConfig._obsStartTime : undefined;
    observability.addBreadcrumb('API', `${method} ${url} (${response.status})`, {
      status: response.status,
      durationMs,
    });
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;
    const status = error.response?.status;

    if (status === 401 && originalRequest && !originalRequest._retry && !originalRequest.skipAuth) {
      const reqHeaders = AxiosHeaders.from(originalRequest.headers);
      const hasBearerAuth = reqHeaders.has('Authorization');
      const hasDeviceToken = reqHeaders.has('X-Device-Token');
      const hasBoundTable = Boolean(useGuestOrderStore.getState().boundTable);

      if (!hasBearerAuth && (hasDeviceToken || hasBoundTable)) {
        const guestState = useGuestOrderStore.getState();
        const wasBound = Boolean(guestState.deviceToken || guestState.boundTable);
        guestState.unbindTable();
        const normalized = normalizeApiError(error);
        if (wasBound) {
          toast.error(normalized.message);
          NavigationService.reset('DeviceBindScreen');
        }
        recordApiErrorBreadcrumb(originalRequest, error);
        return Promise.reject(normalized);
      }

      const { refreshToken, updateTokens, clearSession } = useAuthStore.getState();

      if (!refreshToken) {
        clearSession();
        recordApiErrorBreadcrumb(originalRequest, error);
        return Promise.reject(normalizeApiError(error));
      }

      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(newToken => {
            const headers = AxiosHeaders.from(originalRequest.headers);
            headers.set('Authorization', `Bearer ${newToken}`);
            originalRequest.headers = headers;
            return apiClient(originalRequest as AxiosRequestConfig);
          })
          .catch(queueError => Promise.reject(normalizeApiError(queueError)));
      }

      isRefreshing = true;

      try {
        const handler = customRefreshHandler ?? defaultRefreshHandler;
        const result = await handler(refreshToken);
        updateTokens(result);
        flushQueue(null, result.accessToken);

        const headers = AxiosHeaders.from(originalRequest.headers);
        headers.set('Authorization', `Bearer ${result.accessToken}`);
        originalRequest.headers = headers;
        return apiClient(originalRequest as AxiosRequestConfig);
      } catch (refreshError) {
        flushQueue(refreshError, null);
        clearSession();
        return Promise.reject(normalizeApiError(refreshError));
      } finally {
        isRefreshing = false;
      }
    }

    recordApiErrorBreadcrumb(originalRequest, error);
    return Promise.reject(normalizeApiError(error));
  },
);

export default apiClient;
