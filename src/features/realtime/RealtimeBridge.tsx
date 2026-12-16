import { memo, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import i18n from '@/i18n/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { toast } from '@/components/ui/alert/useAlertStore';
import { hapticFeedback } from '@/utils/haptics';
import { formatCurrency } from '@/utils/formatters';
import logger from '@/utils/logger';
import { realtimeBus, type RealtimeMessage } from './realtimeBus';
import { resolveChannelForRole, startSseSubscription } from './sseClient';

const getStringField = (payload: Record<string, unknown> | null, key: string): string => {
  const value = payload?.[key];
  return typeof value === 'string' && value.trim() ? value.trim() : '';
};

const getNumberField = (payload: Record<string, unknown> | null, key: string): number | null => {
  const value = payload?.[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
};

const notifyRealtimeMessage = (message: RealtimeMessage) => {
  const { event, payload } = message;
  if (event === 'CONNECTED') {
    logger.debug('[SSE] Connected', payload);
    return;
  }

  const orderCode =
    getStringField(payload, 'orderCode') || `#${getNumberField(payload, 'id') ?? ''}`;
  const tableName =
    getStringField(payload, 'tableName') || `#${getNumberField(payload, 'tableId') ?? ''}`;

  switch (event) {
    case 'ORDER_CREATED':
      hapticFeedback.success();
      toast.success(i18n.t('realtime.order_created', { table: tableName, code: orderCode }));
      break;
    case 'ORDER_ITEM_ADDED':
      hapticFeedback.success();
      toast.success(i18n.t('realtime.order_item_added', { table: tableName, code: orderCode }));
      break;
    case 'ORDER_ITEM_CANCELLED':
      hapticFeedback.warning();
      toast.warning(i18n.t('realtime.order_item_cancelled', { table: tableName, code: orderCode }));
      break;
    case 'ORDER_CANCELLED':
      hapticFeedback.warning();
      toast.warning(i18n.t('realtime.order_cancelled', { table: tableName, code: orderCode }));
      break;
    case 'PAYMENT_REQUESTED':
      hapticFeedback.warning();
      toast.warning(i18n.t('realtime.payment_requested', { table: tableName, code: orderCode }));
      break;
    case 'PAYMENT_COMPLETED': {
      const finalAmount = getNumberField(payload, 'finalAmount') ?? 0;
      hapticFeedback.success();
      toast.success(
        i18n.t('realtime.payment_completed', {
          amount: formatCurrency(finalAmount),
        }),
      );
      break;
    }
    default:
      break;
  }
};

const RealtimeBridge: React.FC = () => {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const accessToken = useAuthStore(state => state.accessToken);
  const role = useAuthStore(state => state.user?.role);
  const appStateRef = useRef<string>(AppState.currentState || 'active');

  useEffect(() => {
    const channel = isAuthenticated && accessToken ? resolveChannelForRole(role) : null;
    if (!channel || !accessToken) return;

    let stopFn = startSseSubscription({
      token: accessToken,
      channel,
      onMessage: msg => {
        notifyRealtimeMessage(msg);
        realtimeBus.emit(msg);
      },
    });

    const subscription = AppState.addEventListener('change', nextState => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;
      if (prevState !== 'active' && nextState === 'active') {
        stopFn();
        stopFn = startSseSubscription({
          token: accessToken,
          channel,
          onMessage: msg => {
            notifyRealtimeMessage(msg);
            realtimeBus.emit(msg);
          },
        });
      }
    });

    return () => {
      subscription.remove();
      stopFn();
    };
  }, [accessToken, isAuthenticated, role]);

  return null;
};

export default memo(RealtimeBridge);
