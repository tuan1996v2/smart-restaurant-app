import React, { memo, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import { toast } from '@/components/ui/alert/useAlertStore';
import type { IngredientRequest, IngredientResponse } from '@/api/types';
import { createInventoryStyles } from '../screens/InventoryScreen.styles';

const INGREDIENT_FORM_SNAP_POINTS = [0.78, 0.92];

interface IngredientFormSheetProps {
  visible: boolean;
  editingIngredient: IngredientResponse | null;
  onClose: () => void;
  onSubmit: (payload: IngredientRequest, editingId?: number) => Promise<void>;
  styles: ReturnType<typeof createInventoryStyles>;
}

const IngredientFormSheet: React.FC<IngredientFormSheetProps> = ({
  visible,
  editingIngredient,
  onClose,
  onSubmit,
  styles,
}) => {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('kg');
  const [quantityText, setQuantityText] = useState('0');
  const [thresholdText, setThresholdText] = useState('5');
  const [costText, setCostText] = useState('0');

  useEffect(() => {
    if (!visible) return;
    if (editingIngredient) {
      setCode(editingIngredient.code);
      setName(editingIngredient.name);
      setUnit(editingIngredient.unit);
      setQuantityText(String(editingIngredient.quantity));
      setThresholdText(String(editingIngredient.minThreshold));
      setCostText(String(editingIngredient.costPrice));
    } else {
      setCode('');
      setName('');
      setUnit('kg');
      setQuantityText('0');
      setThresholdText('5');
      setCostText('0');
    }
  }, [editingIngredient, visible]);

  const handleSave = () => {
    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();
    const trimmedUnit = unit.trim();
    const quantity = Number.parseFloat(quantityText);
    const minThreshold = Number.parseFloat(thresholdText);
    const costPrice = Number.parseFloat(costText);

    if (
      !trimmedCode ||
      !trimmedName ||
      !trimmedUnit ||
      !Number.isFinite(quantity) ||
      quantity < 0 ||
      !Number.isFinite(minThreshold) ||
      minThreshold < 0 ||
      !Number.isFinite(costPrice) ||
      costPrice < 0
    ) {
      toast.warning(t('inventory.form_validation'));
      return;
    }

    onSubmit(
      {
        code: trimmedCode,
        name: trimmedName,
        unit: trimmedUnit,
        quantity,
        minThreshold,
        costPrice,
      },
      editingIngredient?.id,
    );
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={editingIngredient ? t('inventory.edit_title') : t('inventory.add_title')}
      snapPoints={INGREDIENT_FORM_SNAP_POINTS}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.sheetContent}>
        <View style={styles.sheetDualRow}>
          <AppTextInput
            label={t('inventory.code_label')}
            required
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            placeholder="NL-001"
            containerStyle={styles.sheetHalfCol}
          />
          <AppTextInput
            label={t('inventory.unit_label')}
            required
            value={unit}
            onChangeText={setUnit}
            placeholder="kg / chai / bó"
            containerStyle={styles.sheetHalfCol}
          />
        </View>

        <AppTextInput
          label={t('inventory.name_label')}
          required
          value={name}
          onChangeText={setName}
          placeholder={t('inventory.name_placeholder')}
          containerStyle={styles.sheetInput}
        />

        <View style={styles.sheetDualRow}>
          <AppTextInput
            label={t('inventory.current_qty')}
            required
            value={quantityText}
            onChangeText={setQuantityText}
            keyboardType="numeric"
            containerStyle={styles.sheetHalfCol}
          />
          <AppTextInput
            label={t('inventory.min_threshold')}
            required
            value={thresholdText}
            onChangeText={setThresholdText}
            keyboardType="numeric"
            containerStyle={styles.sheetHalfCol}
          />
        </View>

        <AppTextInput
          label={t('inventory.cost_price')}
          required
          value={costText}
          onChangeText={setCostText}
          keyboardType="numeric"
          containerStyle={styles.sheetInput}
        />

        <AppButton
          title={editingIngredient ? t('floors.save_changes') : t('inventory.create_cta')}
          onPress={handleSave}
        />
      </ScrollView>
    </AppBottomSheet>
  );
};

export default memo(IngredientFormSheet);
