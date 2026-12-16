import type { KitchenItemStatus } from '@/api/types';

export const KITCHEN_STATUS_ORDER: Record<KitchenItemStatus, number> = {
  PENDING: 0,
  COOKING: 1,
  READY: 2,
  SERVED: 3,
};

export const NEXT_STATUS: Record<KitchenItemStatus, KitchenItemStatus | null> = {
  PENDING: 'COOKING',
  COOKING: 'READY',
  READY: 'SERVED',
  SERVED: null,
};

export const getKitchenTone = (status?: KitchenItemStatus) => {
  switch (status) {
    case 'SERVED':
      return 'success' as const;
    case 'READY':
      return 'primary' as const;
    case 'COOKING':
      return 'warning' as const;
    default:
      return 'neutral' as const;
  }
};

export const canActForNextStatus = (
  nextStatus: KitchenItemStatus | null,
  canKitchenCook: boolean,
  canServeDish: boolean,
): boolean => {
  if (!nextStatus) return false;
  if (nextStatus === 'SERVED') return canServeDish;
  return canKitchenCook;
};

/**
 * Tier 0: actionable by the current user (floats to top),
 * Tier 1: awaiting another department (e.g. READY for Chef),
 * Tier 2: SERVED (always at bottom).
 */
export const getStatusPriorityTier = (
  status: KitchenItemStatus | undefined,
  canKitchenCook: boolean,
  canServeDish: boolean,
): number => {
  const normalized = status ?? 'PENDING';
  if (canActForNextStatus(NEXT_STATUS[normalized], canKitchenCook, canServeDish)) return 0;
  if (normalized === 'SERVED') return 2;
  return 1;
};
