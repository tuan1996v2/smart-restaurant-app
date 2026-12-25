import React, { memo, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import AppButton from '@/components/ui/appButton/AppButton';
import AppSwitch from '@/components/ui/appSwitch/AppSwitch';
import AppText from '@/components/ui/appText/AppText';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import { toast } from '@/components/ui/alert/useAlertStore';
import type { CategoryRequest, CategoryResponse } from '@/api/types';
import { createMenuManageStyles } from '../../screens/MenuManagementScreen.styles';

const CATEGORY_SHEET_SNAP_POINTS = [0.56, 0.72];

interface CategoryFormSheetProps {
  visible: boolean;
  editingCategory: CategoryResponse | null;
  defaultSortOrder: number;
  onClose: () => void;
  onSubmit: (payload: CategoryRequest, editingId?: number) => Promise<void>;
  styles: ReturnType<typeof createMenuManageStyles>;
}

const CategoryFormSheet: React.FC<CategoryFormSheetProps> = ({
  visible,
  editingCategory,
  defaultSortOrder,
  onClose,
  onSubmit,
  styles,
}) => {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  const [sortOrderText, setSortOrderText] = useState('0');
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (!visible) return;
    if (editingCategory) {
      setName(editingCategory.name);
      setSortOrderText(String(editingCategory.sortOrder));
      setActive(editingCategory.active);
    } else {
      setName('');
      setSortOrderText(String(defaultSortOrder));
      setActive(true);
    }
  }, [defaultSortOrder, editingCategory, visible]);

  const handleSave = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.warning(t('menu_manage.category_validation'));
      return;
    }
    const sortOrder = Math.max(0, Number.parseInt(sortOrderText, 10) || 0);
    onSubmit({ name: trimmedName, sortOrder, active }, editingCategory?.id);
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={
        editingCategory ? t('menu_manage.edit_category_title') : t('menu_manage.add_category_title')
      }
      snapPoints={CATEGORY_SHEET_SNAP_POINTS}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.sheetContent}>
        <AppTextInput
          label={t('menu_manage.category_name_label')}
          required
          value={name}
          onChangeText={setName}
          placeholder={t('menu_manage.category_name_placeholder')}
          containerStyle={styles.sheetInput}
        />

        <AppTextInput
          label={t('floors.sort_order_label')}
          value={sortOrderText}
          onChangeText={setSortOrderText}
          keyboardType="numeric"
          containerStyle={styles.sheetInput}
        />

        <View style={styles.switchRow}>
          <AppText variant="body" weight="semibold">
            {t('menu_manage.category_active_label')}
          </AppText>
          <AppSwitch size="sm" value={active} onValueChange={setActive} />
        </View>

        <AppButton
          title={editingCategory ? t('floors.save_changes') : t('menu_manage.create_category_cta')}
          onPress={handleSave}
        />
      </ScrollView>
    </AppBottomSheet>
  );
};

export default memo(CategoryFormSheet);
