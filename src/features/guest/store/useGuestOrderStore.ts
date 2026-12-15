import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { MenuItemResponse, TableResponse } from '@/api/types';
import { mmkvStorage, STORAGE_KEYS } from '@/storage/mmkv';

export interface CartItem {
  menuItem: MenuItemResponse;
  quantity: number;
  note: string;
}

interface GuestOrderState {
  selectedTable: TableResponse | null;
  activeOrderId: number | null;
  cartItems: CartItem[];
  selectTable: (table: TableResponse, existingOrderId?: number | null) => void;
  setActiveOrderId: (orderId: number | null) => void;
  addToCart: (menuItem: MenuItemResponse) => void;
  updateQuantity: (menuItemId: number, delta: number) => void;
  updateNote: (menuItemId: number, note: string) => void;
  removeFromCart: (menuItemId: number) => void;
  clearCart: () => void;
  resetGuestSession: () => void;
}

export const useGuestOrderStore = create<GuestOrderState>()(
  persist(
    set => ({
      selectedTable: null,
      activeOrderId: null,
      cartItems: [],

      selectTable: (table, existingOrderId) =>
        set(state => {
          const isSameTable = state.selectedTable?.id === table.id;
          return {
            selectedTable: table,
            activeOrderId:
              existingOrderId !== undefined
                ? existingOrderId
                : isSameTable
                ? state.activeOrderId
                : null,
          };
        }),

      setActiveOrderId: orderId => set({ activeOrderId: orderId }),

      addToCart: menuItem =>
        set(state => {
          const existing = state.cartItems.find(item => item.menuItem.id === menuItem.id);
          if (existing) {
            return {
              cartItems: state.cartItems.map(item =>
                item.menuItem.id === menuItem.id ? { ...item, quantity: item.quantity + 1 } : item,
              ),
            };
          }
          return {
            cartItems: [...state.cartItems, { menuItem, quantity: 1, note: '' }],
          };
        }),

      updateQuantity: (menuItemId, delta) =>
        set(state => ({
          cartItems: state.cartItems
            .map(item =>
              item.menuItem.id === menuItemId ? { ...item, quantity: item.quantity + delta } : item,
            )
            .filter(item => item.quantity > 0),
        })),

      updateNote: (menuItemId, note) =>
        set(state => ({
          cartItems: state.cartItems.map(item =>
            item.menuItem.id === menuItemId ? { ...item, note } : item,
          ),
        })),

      removeFromCart: menuItemId =>
        set(state => ({
          cartItems: state.cartItems.filter(item => item.menuItem.id !== menuItemId),
        })),

      clearCart: () => set({ cartItems: [] }),

      resetGuestSession: () =>
        set({
          selectedTable: null,
          activeOrderId: null,
          cartItems: [],
        }),
    }),
    {
      name: STORAGE_KEYS.GUEST_ORDER,
      storage: createJSONStorage(() => mmkvStorage),
      partialize: state => ({
        selectedTable: state.selectedTable,
        activeOrderId: state.activeOrderId,
        cartItems: state.cartItems,
      }),
    },
  ),
);
