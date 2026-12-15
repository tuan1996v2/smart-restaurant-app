import type { MenuItemResponse, TableResponse } from '@/api/types';
import { useGuestOrderStore } from '@/features/guest/store/useGuestOrderStore';
import { storage } from '@/storage/mmkv';

const TABLE_ONE: TableResponse = {
  id: 1,
  code: 'BAN-T1-01',
  name: 'Bàn 01 - Tầng 1',
  area: 'Tầng 1',
  capacity: 4,
  status: 'AVAILABLE',
  statusLabel: 'Trống',
  activeOrderId: null,
  paymentRequested: false,
};

const TABLE_TWO: TableResponse = {
  id: 2,
  code: 'BAN-T1-02',
  name: 'Bàn 02 - Tầng 1',
  area: 'Tầng 1',
  capacity: 6,
  status: 'OCCUPIED',
  statusLabel: 'Đang có khách',
  activeOrderId: 99,
  paymentRequested: true,
};

const DISH_ONE: MenuItemResponse = {
  id: 10,
  categoryId: 1,
  categoryName: 'Món chính',
  code: 'MON-010',
  name: 'Phở Bò',
  price: 75000,
  status: 'AVAILABLE',
  statusLabel: 'Còn món',
};

describe('useGuestOrderStore (Bound iPad vs Staff Table Operations)', () => {
  beforeEach(() => {
    storage.clearAll();
    useGuestOrderStore.getState().unbindTable();
    useGuestOrderStore.getState().clearStaffOrder();
  });

  it('keeps boundTable intact when clearing completed activeOrder', () => {
    const store = useGuestOrderStore.getState();
    store.bindTable(TABLE_ONE, 45);
    store.addToCart(DISH_ONE);

    expect(useGuestOrderStore.getState().boundTable?.id).toBe(1);
    expect(useGuestOrderStore.getState().activeOrderId).toBe(45);
    expect(useGuestOrderStore.getState().cartItems).toHaveLength(1);

    store.clearActiveOrder();

    expect(useGuestOrderStore.getState().boundTable?.id).toBe(1);
    expect(useGuestOrderStore.getState().activeOrderId).toBeNull();
    expect(useGuestOrderStore.getState().cartItems).toHaveLength(0);
  });

  it('isolates staff table ordering from bound kiosk table state', () => {
    const store = useGuestOrderStore.getState();
    store.bindTable(TABLE_ONE, null);
    store.addToCart(DISH_ONE);

    store.startStaffOrder(TABLE_TWO, 99);
    store.addToStaffCart(DISH_ONE);
    store.updateStaffQuantity(DISH_ONE.id, 1);

    expect(useGuestOrderStore.getState().boundTable?.id).toBe(1);
    expect(useGuestOrderStore.getState().cartItems[0]?.quantity).toBe(1);

    expect(useGuestOrderStore.getState().staffTargetTable?.id).toBe(2);
    expect(useGuestOrderStore.getState().staffActiveOrderId).toBe(99);
    expect(useGuestOrderStore.getState().staffCartItems[0]?.quantity).toBe(2);

    store.clearStaffOrder();
    expect(useGuestOrderStore.getState().boundTable?.id).toBe(1);
    expect(useGuestOrderStore.getState().staffTargetTable).toBeNull();
  });
});
