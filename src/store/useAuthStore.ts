import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { secureMmkvStorage, STORAGE_KEYS } from '@/storage/mmkv';
import { observability } from '@/libs/observability';
import analytics from '@/utils/analytics';

export interface AuthUser {
  id: string;
  name: string;
  email?: string;
  avatar?: string;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  setSession: (payload: { accessToken: string; refreshToken?: string; user?: AuthUser }) => void;
  updateTokens: (payload: { accessToken: string; refreshToken?: string }) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    set => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      setSession: ({ accessToken, refreshToken, user }) => {
        if (user?.id) {
          observability.setUser({ id: user.id });
          analytics.setUserId(user.id);
        }
        set(state => ({
          accessToken,
          refreshToken: refreshToken ?? state.refreshToken,
          user: user ?? state.user,
          isAuthenticated: Boolean(accessToken),
        }));
      },
      updateTokens: ({ accessToken, refreshToken }) =>
        set(state => ({
          accessToken,
          refreshToken: refreshToken ?? state.refreshToken,
          isAuthenticated: Boolean(accessToken),
        })),
      clearSession: () => {
        observability.clearUser();
        analytics.reset();
        set({
          accessToken: null,
          refreshToken: null,
          user: null,
          isAuthenticated: false,
        });
      },
    }),
    {
      name: STORAGE_KEYS.AUTH,
      storage: createJSONStorage(() => secureMmkvStorage),
      partialize: state => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
