import React, { memo, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppText from '@/components/ui/appText/AppText';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import { toast } from '@/components/ui/alert/useAlertStore';
import { ThemeTokens } from '@/theme/Colors';
import { useThemeStore } from '@/store/useThemeStore';
import type { IngredientResponse } from '@/api/types';
import { createInventoryStyles } from '../screens/InventoryScreen.styles';

const ADJUST_STOCK_SNAP_POINTS = [0.64, 0.8];

interface AdjustStockSheetProps {
  visible: boolean;
  ingredient: IngredientResponse | null;
  onClose: () => void;
  onSubmit: (id: number, delta: number, reason?: string) => Promise<void>;
  styles: ReturnType<typeof createInventoryStyles>;
}

const QUICK_DELTAS = [1, 5, 10, 20] as const;

const AdjustStockSheet: React.FC<AdjustStockSheetProps> = ({
  visible,
  ingredient,
  onClose,
  onSubmit,
  styles,
}) => {
  const { t } = useTranslation();
  const mode = useThemeStore(state => state.mode);
  const theme = ThemeTokens[mode];

  const [direction, setDirection] = useState<'IN' | 'OUT'>('IN');
  const [amountText, setAmountText] = useState('5');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!visible) return;
    setDirection('IN');
    setAmountText('5');
    setReason('');
  }, [visible]);

  const handleConfirm = () => {
    if (!ingredient) return;
    const raw = Number.parseFloat(amountText);
    if (!Number.isFinite(raw) || raw <= 0) {
      toast.warning(t('inventory.adjust_amount_invalid'));
      return;
    }
    const delta = direction === 'IN' ? raw : -raw;
    onSubmit(ingredient.id, delta, reason.trim() || undefined);
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('inventory.adjust_sheet_title')}
      subtitle={ingredient?.name}
      snapPoints={ADJUST_STOCK_SNAP_POINTS}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.sheetContent}>
        {ingredient ? (
          <View style={styles.currentStockCard}>
            <AppText variant="caption" color="secondary">
              {t('inventory.current_qty')}
            </AppText>
            <AppText variant="h3" color={ingredient.lowStock ? 'error' : 'primary'}>
              {ingredient.quantity} {ingredient.unit}
            </AppText>
          </View>
        ) : null}

        <View style={styles.tabsRow}>
          <AppTag
            label={t('inventory.stock_in')}
            tone="success"
            variant="soft"
            size="lg"
            selected={direction === 'IN'}
            onPress={() => setDirection('IN')}
          />
          <AppTag
            label={t('inventory.stock_out')}
            tone="error"
            variant="soft"
            size="lg"
            selected={direction === 'OUT'}
            onPress={() => setDirection('OUT')}
          />
        </View>

        <View style={styles.presetsRow}>
          {QUICK_DELTAS.map(val => (
            <AppTag
              key={val}
              label={`${direction === 'IN' ? '+' : '-'}${val}`}
              tone="primary"
              variant="outline"
              size="sm"
              selected={amountText === String(val)}
              onPress={() => setAmountText(String(val))}
            />
          ))}
        </View>

        <AppTextInput
          label={t('inventory.adjust_amount_label', { unit: ingredient?.unit || '' })}
          required
          value={amountText}
          onChangeText={setAmountText}
          keyboardType="numeric"
          containerStyle={styles.sheetInput}
        />

        <AppTextInput
          label={t('inventory.adjust_reason_label')}
          value={reason}
          onChangeText={setReason}
          placeholder={t('inventory.adjust_reason_placeholder')}
          containerStyle={styles.sheetInput}
        />

        <AppButton
          title={
            direction === 'IN' ? t('inventory.confirm_stock_in') : t('inventory.confirm_stock_out')
          }
          color={direction === 'IN' ? theme.success : theme.warning}
          onPress={handleConfirm}
        />
      </ScrollView>
    </AppBottomSheet>
  );
};

export default memo(AdjustStockSheet);
