import type { FloorResponse, MenuItemResponse, OrderResponse, TableResponse } from '@/api/types';

export const FLASHLIST_STABLE_CONFIG = { disabled: true } as const;

export const mergeUniqueById = <T extends { id: number }>(prev: T[], next: T[]): T[] => {
  if (next.length === 0) return prev;
  const seen = new Set(prev.map(entry => entry.id));
  const uniqueNext = next.filter(entry => !seen.has(entry.id));
  return uniqueNext.length > 0 ? [...prev, ...uniqueNext] : prev;
};

export const isSameTableSnapshot = (
  a: TableResponse | null | undefined,
  b: TableResponse | null | undefined,
): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.code === b.code &&
    a.name === b.name &&
    a.area === b.area &&
    a.capacity === b.capacity &&
    a.status === b.status &&
    a.statusLabel === b.statusLabel &&
    a.activeOrderId === b.activeOrderId &&
    a.paymentRequested === b.paymentRequested &&
    a.deviceBound === b.deviceBound &&
    a.boundDeviceId === b.boundDeviceId &&
    a.boundDeviceName === b.boundDeviceName &&
    a.boundByName === b.boundByName &&
    a.boundAt === b.boundAt
  );
};

export const isSameOrderSnapshot = (
  a: OrderResponse | null | undefined,
  b: OrderResponse | null | undefined,
): boolean => {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.status === b.status &&
    a.statusLabel === b.statusLabel &&
    a.tableId === b.tableId &&
    a.tableName === b.tableName &&
    a.totalAmount === b.totalAmount &&
    a.paymentRequested === b.paymentRequested &&
    a.items.length === b.items.length &&
    a.items.every(
      (item, idx) =>
        item.id === b.items[idx]?.id &&
        item.quantity === b.items[idx]?.quantity &&
        item.lineTotal === b.items[idx]?.lineTotal &&
        item.kitchenStatus === b.items[idx]?.kitchenStatus &&
        item.kitchenStatusLabel === b.items[idx]?.kitchenStatusLabel &&
        item.note === b.items[idx]?.note &&
        item.imageUrl === b.items[idx]?.imageUrl,
    )
  );
};

export const isSameFloorsList = (a: FloorResponse[], b: FloorResponse[]): boolean =>
  a.length === b.length &&
  a.every(
    (f, idx) =>
      f.id === b[idx]?.id &&
      f.code === b[idx]?.code &&
      f.name === b[idx]?.name &&
      f.sortOrder === b[idx]?.sortOrder &&
      f.tableCount === b[idx]?.tableCount,
  );

export const isSameTablesList = (a: TableResponse[], b: TableResponse[]): boolean =>
  a.length === b.length && a.every((t, idx) => isSameTableSnapshot(t, b[idx]));

export const isSameDishesList = (a: MenuItemResponse[], b: MenuItemResponse[]): boolean =>
  a.length === b.length &&
  a.every(
    (dish, idx) =>
      dish.id === b[idx]?.id &&
      dish.status === b[idx]?.status &&
      dish.price === b[idx]?.price &&
      dish.name === b[idx]?.name &&
      dish.imageUrl === b[idx]?.imageUrl,
  );
