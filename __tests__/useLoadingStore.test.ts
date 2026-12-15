import { GlobalLoading, useLoadingStore } from '@/store/useLoadingStore';

describe('useLoadingStore (ref-counted GlobalLoading)', () => {
  beforeEach(() => {
    GlobalLoading.reset();
  });

  it('keeps loading visible until all concurrent requests finish', () => {
    GlobalLoading.show('Request 1');
    GlobalLoading.show('Request 2');

    expect(useLoadingStore.getState().loadingCount).toBe(2);
    expect(useLoadingStore.getState().isLoading).toBe(true);
    expect(useLoadingStore.getState().message).toBe('Request 2');

    // First request finishes — second still running
    GlobalLoading.hide();
    expect(useLoadingStore.getState().loadingCount).toBe(1);
    expect(useLoadingStore.getState().isLoading).toBe(true);

    // Second request finishes — now hidden
    GlobalLoading.hide();
    expect(useLoadingStore.getState().loadingCount).toBe(0);
    expect(useLoadingStore.getState().isLoading).toBe(false);
    expect(useLoadingStore.getState().message).toBeUndefined();
  });

  it('never drops loadingCount below zero on extra hide calls', () => {
    GlobalLoading.hide();
    GlobalLoading.hide();
    expect(useLoadingStore.getState().loadingCount).toBe(0);
    expect(useLoadingStore.getState().isLoading).toBe(false);
  });
});
