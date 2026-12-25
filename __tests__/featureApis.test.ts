import apiClient from '@/api/apiClient';
import { ENDPOINTS } from '@/api/endpoints';
import { kitchenApi } from '@/features/kitchen/api/kitchenApi';
import { cashierApi } from '@/features/cashier/api/cashierApi';
import { inventoryApi } from '@/features/inventory/api/inventoryApi';
import { adminApi } from '@/features/admin/api/adminApi';

jest.mock('@/api/apiClient', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
  unwrapApiResponse: <T>(res: { data: T }) => res.data,
}));

const mockedClient = apiClient as jest.Mocked<typeof apiClient>;

describe('feature API contracts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('calls kitchenApi endpoints with expected params and body', async () => {
    mockedClient.get.mockResolvedValue({ data: { data: [] } });
    mockedClient.patch.mockResolvedValue({ data: { data: [] } });

    await kitchenApi.getOpenOrders(1, 15);
    expect(mockedClient.get).toHaveBeenCalledWith(ENDPOINTS.ORDERS.BASE, {
      params: { status: 'OPEN', page: 1, size: 15 },
    });

    await kitchenApi.getBatches('PENDING');
    expect(mockedClient.get).toHaveBeenCalledWith(ENDPOINTS.KITCHEN.BATCHES, {
      params: { status: 'PENDING' },
    });

    await kitchenApi.updateBatchStatus([1, 2], 'COOKING');
    expect(mockedClient.patch).toHaveBeenCalledWith(ENDPOINTS.KITCHEN.UPDATE_BATCH_STATUS, {
      orderItemIds: [1, 2],
      status: 'COOKING',
    });
  });

  it('omits undefined optional params in cashierApi.searchPayments', async () => {
    mockedClient.get.mockResolvedValue({ data: { data: { content: [] } } });
    mockedClient.post.mockResolvedValue({ data: { data: { id: 99 } } });

    await cashierApi.searchPayments({ method: 'BANK_TRANSFER' });
    expect(mockedClient.get).toHaveBeenCalledWith(ENDPOINTS.PAYMENTS.SEARCH, {
      params: { page: 0, size: 20, method: 'BANK_TRANSFER' },
    });

    await cashierApi.getVietQr(42, 8, 10000);
    expect(mockedClient.get).toHaveBeenCalledWith(ENDPOINTS.PAYMENTS.VIETQR(42), {
      params: { vatPercent: 8, discountAmount: 10000 },
    });

    await cashierApi.cancelOrder(42);
    expect(mockedClient.post).toHaveBeenCalledWith(ENDPOINTS.ORDERS.CANCEL(42));
  });

  it('calls inventoryApi adjust and CRUD endpoints cleanly', async () => {
    mockedClient.post.mockResolvedValue({ data: { data: { id: 7 } } });
    mockedClient.delete.mockResolvedValue({ data: { data: null } });

    await inventoryApi.adjust(7, { delta: -3, reason: 'Kiểm kê' });
    expect(mockedClient.post).toHaveBeenCalledWith(ENDPOINTS.INVENTORY.ADJUST(7), {
      delta: -3,
      reason: 'Kiểm kê',
    });

    await inventoryApi.delete(7);
    expect(mockedClient.delete).toHaveBeenCalledWith(ENDPOINTS.INVENTORY.BY_ID(7));
  });

  it('omits empty date filters in adminApi.getDailyRevenueReport and calls role patch', async () => {
    mockedClient.get.mockResolvedValue({ data: { data: [] } });
    mockedClient.patch.mockResolvedValue({ data: { data: { id: 3 } } });

    await adminApi.getDailyRevenueReport('2026-12-01', undefined);
    expect(mockedClient.get).toHaveBeenCalledWith(ENDPOINTS.PAYMENTS.REPORT_DAILY, {
      params: { fromDate: '2026-12-01' },
    });

    await adminApi.updateUserRole(3, 'CASHIER');
    expect(mockedClient.patch).toHaveBeenCalledWith(ENDPOINTS.USERS.UPDATE_ROLE(3), null, {
      params: { role: 'CASHIER' },
    });
  });
});
