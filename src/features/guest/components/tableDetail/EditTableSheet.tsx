import React, { memo, useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppText from '@/components/ui/appText/AppText';
import AppButton from '@/components/ui/appButton/AppButton';
import AppTag from '@/components/ui/appTag/AppTag';
import AppTextInput from '@/components/ui/appTextInput/AppTextInput';
import AppBottomSheet from '@/components/ui/bottomSheet/AppBottomSheet';
import { toast } from '@/components/ui/alert/useAlertStore';
import { GlobalLoading } from '@/store/useLoadingStore';
import { normalizeApiError } from '@/api/apiClient';
import type { FloorResponse, TableResponse } from '@/api/types';
import { guestApi } from '../../api/guestApi';
import { createTableDetailStyles } from '../../screens/TableDetailScreen.styles';

const EDIT_TABLE_SNAP_LANDSCAPE = [0.86];
const EDIT_TABLE_SNAP_PORTRAIT = [0.72];

interface EditTableSheetProps {
  visible: boolean;
  table: TableResponse | null;
  floors: FloorResponse[];
  isTabletLandscape: boolean;
  onClose: () => void;
  onUpdated: (updated: TableResponse) => void;
  styles: ReturnType<typeof createTableDetailStyles>;
}

const EditTableSheet: React.FC<EditTableSheetProps> = ({
  visible,
  table,
  floors,
  isTabletLandscape,
  onClose,
  onUpdated,
  styles,
}) => {
  const { t } = useTranslation();
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editCapacity, setEditCapacity] = useState('4');

  useEffect(() => {
    if (visible && table) {
      setEditCode(table.code);
      setEditName(table.name);
      setEditArea(table.area);
      setEditCapacity(String(table.capacity));
    }
  }, [table, visible]);

  const handleSave = useCallback(async () => {
    if (!table) return;
    const code = editCode.trim().toUpperCase();
    const name = editName.trim();
    const area = editArea.trim();
    const capacity = Number.parseInt(editCapacity.trim(), 10);

    if (!code || !name || !area || !Number.isFinite(capacity) || capacity < 1) {
      toast.warning(t('table_detail.table_form_invalid'));
      return;
    }

    GlobalLoading.show(t('table_detail.updating_table'));
    try {
      const updated = await guestApi.updateTable(table.id, { code, name, area, capacity });
      onClose();
      onUpdated(updated);
      toast.success(t('table_detail.updated_table_success'));
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [editArea, editCapacity, editCode, editName, onClose, onUpdated, t, table]);

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('table_detail.edit_table_title')}
      snapPoints={isTabletLandscape ? EDIT_TABLE_SNAP_LANDSCAPE : EDIT_TABLE_SNAP_PORTRAIT}>
      <View style={styles.sheetContent}>
        <View style={styles.sheetDualRow}>
          <AppTextInput
            label={t('table_detail.table_code_label')}
            value={editCode}
            onChangeText={setEditCode}
            autoCapitalize="characters"
            containerStyle={styles.sheetCodeCol}
          />
          <AppTextInput
            label={t('table_detail.capacity_label')}
            value={editCapacity}
            onChangeText={setEditCapacity}
            keyboardType="number-pad"
            containerStyle={styles.sheetCapacityCol}
          />
        </View>

        <AppTextInput
          label={t('table_detail.table_name_label')}
          value={editName}
          onChangeText={setEditName}
          containerStyle={styles.sheetInputCompact}
        />

        {floors.length > 0 ? (
          <View>
            <AppText variant="label" color="secondary" style={styles.sheetSectionLabel}>
              {t('guest.area_filter_label')}
            </AppText>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalChipRow}>
              {floors.map(floor => (
                <AppTag
                  key={floor.id}
                  label={floor.name}
                  size="sm"
                  variant="soft"
                  tone="primary"
                  selected={editArea === floor.name}
                  onPress={() => setEditArea(floor.name)}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        <AppTextInput
          label={t('table_detail.area_input_label')}
          value={editArea}
          onChangeText={setEditArea}
          containerStyle={styles.sheetInputCompact}
        />
        <AppButton title={t('floors.save_changes')} size="lg" onPress={handleSave} />
      </View>
    </AppBottomSheet>
  );
};

export default memo(EditTableSheet);
