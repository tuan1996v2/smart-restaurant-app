import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { MenuItemResponse, TableDeviceBindingResponse, TableResponse } from '@/api/types';
import { mmkvStorage, STORAGE_KEYS } from '@/storage/mmkv';
import { isSameTableSnapshot } from '../utils/snapshotEquality';

export interface CartItem {
  menuItem: MenuItemResponse;
  quantity: number;
  note: string;
}

const addCartItem = (items: CartItem[], menuItem: MenuItemResponse): CartItem[] => {
  const existing = items.find(item => item.menuItem.id === menuItem.id);
  if (existing) {
    return items.map(item =>
      item.menuItem.id === menuItem.id ? { ...item, quantity: item.quantity + 1 } : item,
    );
  }
  return [...items, { menuItem, quantity: 1, note: '' }];
};

const updateCartQuantity = (items: CartItem[], menuItemId: number, delta: number): CartItem[] =>
  items
    .map(item =>
      item.menuItem.id === menuItemId ? { ...item, quantity: item.quantity + delta } : item,
    )
    .filter(item => item.quantity > 0);

const updateCartNote = (items: CartItem[], menuItemId: number, note: string): CartItem[] =>
  items.map(item => (item.menuItem.id === menuItemId ? { ...item, note } : item));

const removeCartItem = (items: CartItem[], menuItemId: number): CartItem[] =>
  items.filter(item => item.menuItem.id !== menuItemId);

interface GuestOrderState {
  // Bound table for this iPad kiosk (persisted, verified via X-Device-Token)
  boundTable: TableResponse | null;
  deviceToken: string | null;
  boundDeviceName: string | null;
  activeOrderId: number | null;
  cartItems: CartItem[];

  // Ephemeral target table when Staff places/adds an order from Table List / Detail
  staffTargetTable: TableResponse | null;
  staffActiveOrderId: number | null;
  staffCartItems: CartItem[];

  bindTable: (table: TableResponse, existingOrderId?: number | null) => void;
  applyDeviceBinding: (binding: TableDeviceBindingResponse) => void;
  unbindTable: () => void;
  syncBoundTable: (table: TableResponse) => void;
  setActiveOrderId: (orderId: number | null) => void;
  addToCart: (menuItem: MenuItemResponse) => void;
  updateQuantity: (menuItemId: number, delta: number) => void;
  updateNote: (menuItemId: number, note: string) => void;
  removeFromCart: (menuItemId: number) => void;
  clearCart: () => void;
  clearActiveOrder: () => void;

  startStaffOrder: (table: TableResponse, existingOrderId?: number | null) => void;
  clearStaffOrder: () => void;
  setStaffActiveOrderId: (orderId: number | null) => void;
  addToStaffCart: (menuItem: MenuItemResponse) => void;
  updateStaffQuantity: (menuItemId: number, delta: number) => void;
  updateStaffNote: (menuItemId: number, note: string) => void;
  removeFromStaffCart: (menuItemId: number) => void;
  clearStaffCart: () => void;
}

export const useGuestOrderStore = create<GuestOrderState>()(
  persist(
    set => ({
      boundTable: null,
      deviceToken: null,
      boundDeviceName: null,
      activeOrderId: null,
      cartItems: [],

      staffTargetTable: null,
      staffActiveOrderId: null,
      staffCartItems: [],

      bindTable: (table, existingOrderId) =>
        set(state => {
          const isSameTable = state.boundTable?.id === table.id;
          return {
            boundTable: table,
            activeOrderId:
              existingOrderId !== undefined
                ? existingOrderId
                : table.activeOrderId !== undefined
                ? table.activeOrderId
                : isSameTable
                ? state.activeOrderId
                : null,
            cartItems: isSameTable ? state.cartItems : [],
          };
        }),

      applyDeviceBinding: binding =>
        set(state => {
          const isSameTable = state.boundTable?.id === binding.tableId;
          const mappedTable: TableResponse = {
            id: binding.tableId,
            code: binding.tableCode,
            name: binding.tableName,
            area: binding.area,
            capacity: binding.capacity,
            status: binding.status,
            statusLabel: binding.statusLabel,
            activeOrderId: binding.activeOrderId ?? null,
            paymentRequested: Boolean(binding.paymentRequested),
            deviceBound: true,
            boundDeviceId: binding.deviceId,
            boundDeviceName: binding.deviceName,
            boundByName: binding.boundByName,
            boundAt: binding.boundAt,
          };
          return {
            boundTable: mappedTable,
            deviceToken: binding.deviceToken,
            boundDeviceName: binding.deviceName,
            activeOrderId: binding.activeOrderId ?? null,
            cartItems: isSameTable ? state.cartItems : [],
          };
        }),

      unbindTable: () =>
        set({
          boundTable: null,
          deviceToken: null,
          boundDeviceName: null,
          activeOrderId: null,
          cartItems: [],
        }),

      syncBoundTable: table =>
        set(state => {
          const nextActiveOrderId =
            table.activeOrderId !== undefined ? table.activeOrderId : state.activeOrderId;
          if (
            isSameTableSnapshot(state.boundTable, table) &&
            state.activeOrderId === nextActiveOrderId
          ) {
            return state;
          }
          return {
            boundTable: table,
            activeOrderId: nextActiveOrderId,
          };
        }),

      setActiveOrderId: orderId => set({ activeOrderId: orderId }),

      addToCart: menuItem => set(state => ({ cartItems: addCartItem(state.cartItems, menuItem) })),

      updateQuantity: (menuItemId, delta) =>
        set(state => ({ cartItems: updateCartQuantity(state.cartItems, menuItemId, delta) })),

      updateNote: (menuItemId, note) =>
        set(state => ({ cartItems: updateCartNote(state.cartItems, menuItemId, note) })),

      removeFromCart: menuItemId =>
        set(state => ({ cartItems: removeCartItem(state.cartItems, menuItemId) })),

      clearCart: () => set({ cartItems: [] }),

      clearActiveOrder: () =>
        set({
          activeOrderId: null,
          cartItems: [],
        }),

      startStaffOrder: (table, existingOrderId) =>
        set(state => {
          const isSame = state.staffTargetTable?.id === table.id;
          return {
            staffTargetTable: table,
            staffActiveOrderId:
              existingOrderId !== undefined ? existingOrderId : table.activeOrderId ?? null,
            staffCartItems: isSame ? state.staffCartItems : [],
          };
        }),

      clearStaffOrder: () =>
        set({
          staffTargetTable: null,
          staffActiveOrderId: null,
          staffCartItems: [],
        }),

      setStaffActiveOrderId: orderId => set({ staffActiveOrderId: orderId }),

      addToStaffCart: menuItem =>
        set(state => ({ staffCartItems: addCartItem(state.staffCartItems, menuItem) })),

      updateStaffQuantity: (menuItemId, delta) =>
        set(state => ({
          staffCartItems: updateCartQuantity(state.staffCartItems, menuItemId, delta),
        })),

      updateStaffNote: (menuItemId, note) =>
        set(state => ({ staffCartItems: updateCartNote(state.staffCartItems, menuItemId, note) })),

      removeFromStaffCart: menuItemId =>
        set(state => ({ staffCartItems: removeCartItem(state.staffCartItems, menuItemId) })),

      clearStaffCart: () => set({ staffCartItems: [] }),
    }),
    {
      name: STORAGE_KEYS.GUEST_ORDER,
      storage: createJSONStorage(() => mmkvStorage),
      partialize: state => ({
        boundTable: state.boundTable,
        deviceToken: state.deviceToken,
        boundDeviceName: state.boundDeviceName,
        activeOrderId: state.activeOrderId,
        cartItems: state.cartItems,
      }),
    },
  ),
);
