import React, { memo, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppText from '@/components/ui/appText/AppText';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import { toast } from '@/components/ui/alert/useAlertStore';
import type {
  CategoryResponse,
  MenuItemRequest,
  MenuItemResponse,
  MenuItemStatus,
} from '@/api/types';
import { createMenuManageStyles } from '../../screens/MenuManagementScreen.styles';

const MENU_FORM_SNAP_POINTS = [0.8, 0.94];

interface MenuFormSheetProps {
  visible: boolean;
  editingItem: MenuItemResponse | null;
  categories: CategoryResponse[];
  onClose: () => void;
  onSubmit: (payload: MenuItemRequest, editingId?: number) => Promise<void>;
  styles: ReturnType<typeof createMenuManageStyles>;
}

const MenuFormSheet: React.FC<MenuFormSheetProps> = ({
  visible,
  editingItem,
  categories,
  onClose,
  onSubmit,
  styles,
}) => {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [priceText, setPriceText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 0);
  const [status, setStatus] = useState<MenuItemStatus>('AVAILABLE');

  useEffect(() => {
    if (!visible) return;
    if (editingItem) {
      setCode(editingItem.code);
      setName(editingItem.name);
      setPriceText(String(editingItem.price));
      setImageUrl(editingItem.imageUrl ?? '');
      setDescription(editingItem.description ?? '');
      setCategoryId(editingItem.categoryId);
      setStatus(editingItem.status);
    } else {
      setCode('');
      setName('');
      setPriceText('');
      setImageUrl('');
      setDescription('');
      setCategoryId(categories[0]?.id ?? 0);
      setStatus('AVAILABLE');
    }
  }, [categories, editingItem, visible]);

  const handleSave = () => {
    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();
    const numericPrice = Number.parseFloat(priceText);
    if (
      !trimmedCode ||
      !trimmedName ||
      !categoryId ||
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0
    ) {
      toast.warning(t('menu_manage.item_validation'));
      return;
    }

    onSubmit(
      {
        categoryId,
        code: trimmedCode,
        name: trimmedName,
        price: numericPrice,
        imageUrl: imageUrl.trim() || undefined,
        description: description.trim() || undefined,
        status,
      },
      editingItem?.id,
    );
  };

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={editingItem ? t('menu_manage.edit_item_title') : t('menu_manage.add_item_title')}
      snapPoints={MENU_FORM_SNAP_POINTS}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.sheetContent}>
        <View style={styles.sheetDualRow}>
          <AppTextInput
            label={t('menu_manage.item_code_label')}
            required
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            placeholder="MON-001"
            containerStyle={styles.sheetHalfCol}
          />
          <AppTextInput
            label={t('menu_manage.item_price_label')}
            required
            value={priceText}
            onChangeText={setPriceText}
            keyboardType="numeric"
            placeholder="85000"
            containerStyle={styles.sheetHalfCol}
          />
        </View>

        <AppTextInput
          label={t('menu_manage.item_name_label')}
          required
          value={name}
          onChangeText={setName}
          placeholder={t('menu_manage.item_name_placeholder')}
          containerStyle={styles.sheetInput}
        />

        <View>
          <AppText variant="label" color="secondary" style={styles.sheetLabel}>
            {t('menu_manage.item_category_label')}
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}>
            {categories.map(cat => (
              <AppTag
                key={cat.id}
                label={cat.name}
                tone="primary"
                variant="soft"
                size="sm"
                selected={categoryId === cat.id}
                onPress={() => setCategoryId(cat.id)}
              />
            ))}
          </ScrollView>
        </View>

        <View>
          <AppText variant="label" color="secondary" style={styles.sheetLabel}>
            {t('menu_manage.item_status_label')}
          </AppText>
          <View style={styles.chipRow}>
            <AppTag
              label={t('menu_manage.in_stock_short')}
              tone="success"
              variant="soft"
              selected={status === 'AVAILABLE'}
              onPress={() => setStatus('AVAILABLE')}
            />
            <AppTag
              label={t('menu_manage.out_stock_short')}
              tone="error"
              variant="soft"
              selected={status === 'SOLD_OUT'}
              onPress={() => setStatus('SOLD_OUT')}
            />
          </View>
        </View>

        <AppTextInput
          label={t('menu_manage.item_image_label')}
          value={imageUrl}
          onChangeText={setImageUrl}
          placeholder="https://..."
          autoCapitalize="none"
          containerStyle={styles.sheetInput}
        />

        <AppTextInput
          label={t('menu_manage.item_desc_label')}
          value={description}
          onChangeText={setDescription}
          placeholder={t('menu_manage.item_desc_placeholder')}
          containerStyle={styles.sheetInput}
        />

        <AppButton
          title={editingItem ? t('floors.save_changes') : t('menu_manage.create_item_cta')}
          onPress={handleSave}
        />
      </ScrollView>
    </AppBottomSheet>
  );
};

export default memo(MenuFormSheet);
