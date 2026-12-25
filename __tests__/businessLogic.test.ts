import {
  canActForNextStatus,
  getKitchenTone,
  getStatusPriorityTier,
} from '@/features/kitchen/utils/kitchenSorting';
import {
  isSameDishesList,
  isSameFloorsList,
  isSameOrderSnapshot,
  isSameTableSnapshot,
  mergeUniqueById,
} from '@/features/guest/utils/snapshotEquality';
import { lookupTablesByCode } from '@/features/guest/utils/tableBinding';
import { guestApi } from '@/features/guest/api/guestApi';
import type { FloorResponse, MenuItemResponse, OrderResponse, TableResponse } from '@/api/types';

jest.mock('@/features/guest/api/guestApi', () => ({
  guestApi: {
    searchTables: jest.fn(),
  },
}));

const makeTable = (overrides: Partial<TableResponse> = {}): TableResponse => ({
  id: 1,
  code: 'B01',
  name: 'Bàn 01',
  area: 'Tầng 1',
  capacity: 4,
  status: 'AVAILABLE',
  statusLabel: 'Trống',
  deviceBound: false,
  ...overrides,
});

const makeOrder = (overrides: Partial<OrderResponse> = {}): OrderResponse => ({
  id: 10,
  orderCode: 'ORD-0010',
  tableId: 1,
  tableName: 'Bàn 01',
  status: 'OPEN',
  statusLabel: 'Đang mở',
  totalAmount: 100000,
  paymentRequested: false,
  createdAt: '2026-12-25T00:00:00Z',
  items: [
    {
      id: 101,
      menuItemId: 5,
      itemName: 'Phở bò',
      unitPrice: 50000,
      quantity: 2,
      lineTotal: 100000,
      kitchenStatus: 'PENDING',
      kitchenStatusLabel: 'Chờ nấu',
    },
  ],
  ...overrides,
});

describe('kitchenSorting utilities', () => {
  it('maps kitchen item statuses to expected tones', () => {
    expect(getKitchenTone('SERVED')).toBe('success');
    expect(getKitchenTone('READY')).toBe('primary');
    expect(getKitchenTone('COOKING')).toBe('warning');
    expect(getKitchenTone('PENDING')).toBe('neutral');
    expect(getKitchenTone(undefined)).toBe('neutral');
  });

  it('checks permissions for next kitchen status transitions', () => {
    expect(canActForNextStatus(null, true, true)).toBe(false);
    expect(canActForNextStatus('COOKING', true, false)).toBe(true);
    expect(canActForNextStatus('COOKING', false, true)).toBe(false);
    expect(canActForNextStatus('READY', true, false)).toBe(true);
    expect(canActForNextStatus('SERVED', false, true)).toBe(true);
    expect(canActForNextStatus('SERVED', true, false)).toBe(false);
  });

  it('assigns priority tiers by role (actionable -> awaiting -> served)', () => {
    expect(getStatusPriorityTier('PENDING', true, false)).toBe(0);
    expect(getStatusPriorityTier('COOKING', true, false)).toBe(0);
    expect(getStatusPriorityTier('READY', true, false)).toBe(1);
    expect(getStatusPriorityTier('SERVED', true, false)).toBe(2);

    expect(getStatusPriorityTier('READY', false, true)).toBe(0);
    expect(getStatusPriorityTier('PENDING', false, true)).toBe(1);
    expect(getStatusPriorityTier('SERVED', false, true)).toBe(2);
  });
});

describe('snapshotEquality & pagination helpers', () => {
  it('deduplicates appended pages and preserves previous reference when empty or duplicated', () => {
    const prev = [{ id: 1 }, { id: 2 }];
    expect(mergeUniqueById(prev, [])).toBe(prev);
    expect(mergeUniqueById(prev, [{ id: 1 }, { id: 2 }])).toBe(prev);
    expect(mergeUniqueById(prev, [{ id: 2 }, { id: 3 }])).toEqual([
      { id: 1 },
      { id: 2 },
      { id: 3 },
    ]);
  });

  it('compares table snapshots accurately', () => {
    const a = makeTable();
    const b = makeTable();
    expect(isSameTableSnapshot(a, b)).toBe(true);
    expect(isSameTableSnapshot(a, makeTable({ status: 'OCCUPIED' }))).toBe(false);
    expect(isSameTableSnapshot(a, null)).toBe(false);
  });

  it('compares order snapshots including item kitchen status', () => {
    const a = makeOrder();
    const b = makeOrder();
    expect(isSameOrderSnapshot(a, b)).toBe(true);
    expect(
      isSameOrderSnapshot(
        a,
        makeOrder({
          items: [{ ...a.items[0], kitchenStatus: 'COOKING' }],
        }),
      ),
    ).toBe(false);
  });

  it('compares floor and dish lists accurately', () => {
    const floors: FloorResponse[] = [
      { id: 1, code: 'F1', name: 'Tầng 1', sortOrder: 1, tableCount: 5 },
    ];
    expect(isSameFloorsList(floors, [{ ...floors[0] }])).toBe(true);
    expect(isSameFloorsList(floors, [{ ...floors[0], tableCount: 6 }])).toBe(false);

    const dishes: MenuItemResponse[] = [
      {
        id: 1,
        categoryId: 2,
        categoryName: 'Món chính',
        code: 'M01',
        name: 'Bún chả',
        price: 55000,
        status: 'AVAILABLE',
        statusLabel: 'Còn món',
      },
    ];
    expect(isSameDishesList(dishes, [{ ...dishes[0] }])).toBe(true);
    expect(isSameDishesList(dishes, [{ ...dishes[0], status: 'SOLD_OUT' }])).toBe(false);
  });
});

describe('lookupTablesByCode', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns empty result without calling API for blank code', async () => {
    const res = await lookupTablesByCode('   ');
    expect(res).toEqual({ exactMatch: null, candidates: [] });
    expect(guestApi.searchTables).not.toHaveBeenCalled();
  });

  it('prefers exact code match case-insensitively', async () => {
    const t1 = makeTable({ id: 1, code: 'B01' });
    const t2 = makeTable({ id: 2, code: 'B010' });
    (guestApi.searchTables as jest.Mock).mockResolvedValue({
      content: [t2, t1],
      page: 0,
      size: 10,
      totalElements: 2,
      totalPages: 1,
      last: true,
    });

    const res = await lookupTablesByCode(' b01 ');
    expect(guestApi.searchTables).toHaveBeenCalledWith({ keyword: 'B01', page: 0, size: 10 });
    expect(res.exactMatch).toBe(t1);
    expect(res.candidates).toHaveLength(2);
  });

  it('falls back to single candidate when only one table matches', async () => {
    const t1 = makeTable({ id: 9, code: 'VIP1' });
    (guestApi.searchTables as jest.Mock).mockResolvedValue({
      content: [t1],
      page: 0,
      size: 10,
      totalElements: 1,
      totalPages: 1,
      last: true,
    });

    const res = await lookupTablesByCode('vip');
    expect(res.exactMatch).toBe(t1);
  });

  it('returns null exactMatch when multiple non-exact candidates exist', async () => {
    const t1 = makeTable({ id: 1, code: 'A101' });
    const t2 = makeTable({ id: 2, code: 'A102' });
    (guestApi.searchTables as jest.Mock).mockResolvedValue({
      content: [t1, t2],
      page: 0,
      size: 10,
      totalElements: 2,
      totalPages: 1,
      last: true,
    });

    const res = await lookupTablesByCode('A10');
    expect(res.exactMatch).toBeNull();
    expect(res.candidates).toEqual([t1, t2]);
  });
});
