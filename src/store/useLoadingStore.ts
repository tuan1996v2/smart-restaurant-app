import { create } from 'zustand';

interface LoadingStore {
  loadingCount: number;
  isLoading: boolean;
  message?: string;
  showLoading: (message?: string) => void;
  hideLoading: () => void;
  resetLoading: () => void;
}

export const useLoadingStore = create<LoadingStore>(set => ({
  loadingCount: 0,
  isLoading: false,
  message: undefined,
  showLoading: message =>
    set(state => {
      const nextCount = state.loadingCount + 1;
      return {
        loadingCount: nextCount,
        isLoading: true,
        message: message ?? state.message,
      };
    }),
  hideLoading: () =>
    set(state => {
      const nextCount = Math.max(0, state.loadingCount - 1);
      return {
        loadingCount: nextCount,
        isLoading: nextCount > 0,
        message: nextCount > 0 ? state.message : undefined,
      };
    }),
  resetLoading: () => set({ loadingCount: 0, isLoading: false, message: undefined }),
}));

// Helper để gọi ở bất cứ đâu (thậm chí ngoài component như trong Axios Interceptor)
export const GlobalLoading = {
  show: (msg?: string) => useLoadingStore.getState().showLoading(msg),
  hide: () => useLoadingStore.getState().hideLoading(),
  reset: () => useLoadingStore.getState().resetLoading(),
};
