import { create } from 'zustand';
import { toastManager, ToastType } from '../toast/ToastManager';

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface AlertConfig {
  visible: boolean;
  title: string;
  content: string;
  buttons: AlertButton[];
  icon?: React.ReactNode;
}

interface AlertState {
  alert: AlertConfig;
  showAlert: (config: Omit<AlertConfig, 'visible'>) => void;
  hideAlert: () => void;
  clearAlertData: () => void;
  showToast: (message: string, type: ToastType, positionDown?: boolean) => void;
  hideToast: () => void;
}

const EMPTY_ALERT: AlertConfig = { visible: false, title: '', content: '', buttons: [] };

export const useAlertStore = create<AlertState>(set => ({
  alert: EMPTY_ALERT,

  showAlert: config => set({ alert: { ...config, visible: true } }),
  hideAlert: () => set(state => ({ alert: { ...state.alert, visible: false } })),
  clearAlertData: () => set(state => (state.alert.visible ? state : { alert: EMPTY_ALERT })),

  showToast: (message, type, positionDown) => {
    toastManager.show(message, type, positionDown);
  },
  hideToast: () => {
    toastManager.clear();
  },
}));

export const toast = {
  success: (message: string, positionDown?: boolean) => {
    toastManager.show(message, 'success', positionDown);
  },
  error: (message: string, positionDown?: boolean) => {
    toastManager.show(message, 'error', positionDown);
  },
  warning: (message: string, positionDown?: boolean) => {
    toastManager.show(message, 'warning', positionDown);
  },
  hide: () => {
    toastManager.clear();
  },
};
