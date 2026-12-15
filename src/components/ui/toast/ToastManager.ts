export type ToastType = 'success' | 'error' | 'warning';

export interface ToastItem {
  message: string;
  type: ToastType;
  duration?: number;
  positionDown?: boolean;
}

type ShowListener = (item: ToastItem & { duration: number }) => void;
type ClearListener = () => void;

class ToastManager {
  private queue: ToastItem[] = [];
  private isShowing = false;
  private listeners: Set<ShowListener> = new Set();
  private clearListeners: Set<ClearListener> = new Set();

  addListener(listener: ShowListener) {
    this.listeners.add(listener);
    if (this.queue.length > 0 && !this.isShowing) {
      this.process();
    }
  }

  removeListener(listener: ShowListener) {
    this.listeners.delete(listener);
    if (this.listeners.size === 0) {
      this.isShowing = false;
    }
  }

  addClearListener(listener: ClearListener) {
    this.clearListeners.add(listener);
  }

  removeClearListener(listener: ClearListener) {
    this.clearListeners.delete(listener);
  }

  show(message: string, type: ToastType = 'success', positionDown?: boolean, duration?: number) {
    this.queue.push({ message, type, positionDown, duration });
    this.process();
  }

  private process() {
    // Tránh deadlock khi show() được gọi trước lúc ToastContainer mount
    if (this.isShowing || this.queue.length === 0 || this.listeners.size === 0) return;
    this.isShowing = true;

    const item = this.queue.shift();
    if (!item) {
      this.isShowing = false;
      return;
    }

    const queueLength = this.queue.length;
    let displayDuration = item.duration ?? 2000;

    if (queueLength > 20) {
      displayDuration = 100;
    } else if (queueLength > 10) {
      displayDuration = 200;
    } else if (queueLength > 5) {
      displayDuration = 400;
    } else if (queueLength > 2) {
      displayDuration = 800;
    } else if (queueLength > 0) {
      displayDuration = Math.min(displayDuration, 1200);
    }

    const itemWithDuration = {
      ...item,
      duration: displayDuration,
    };

    this.listeners.forEach(listener => listener(itemWithDuration));
  }

  notifyFinished = () => {
    this.isShowing = false;
    this.process();
  };

  clear() {
    this.queue = [];
    this.isShowing = false;
    this.clearListeners.forEach(listener => listener());
  }
}

export const toastManager = new ToastManager();
