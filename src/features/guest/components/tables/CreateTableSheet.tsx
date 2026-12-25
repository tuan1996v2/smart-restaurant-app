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
import type { FloorResponse } from '@/api/types';
import { guestApi } from '../../api/guestApi';
import { createTableSelectionStyles } from '../../screens/TableSelectionScreen.styles';

const TABLE_SHEET_SNAP_LANDSCAPE = [0.86];
const TABLE_SHEET_SNAP_PORTRAIT = [0.72];

interface CreateTableSheetProps {
  visible: boolean;
  floors: FloorResponse[];
  isTabletLandscape: boolean;
  onClose: () => void;
  onCreated: () => void;
  styles: ReturnType<typeof createTableSelectionStyles>;
}

const CreateTableSheet: React.FC<CreateTableSheetProps> = ({
  visible,
  floors,
  isTabletLandscape,
  onClose,
  onCreated,
  styles,
}) => {
  const { t } = useTranslation();
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newArea, setNewArea] = useState('');
  const [newCapacity, setNewCapacity] = useState('4');

  useEffect(() => {
    if (visible) {
      setNewCode('');
      setNewName('');
      setNewArea(floors[0]?.name ?? 'Tầng 1');
      setNewCapacity('4');
    }
  }, [floors, visible]);

  const handleCreateTable = useCallback(async () => {
    const code = newCode.trim().toUpperCase();
    const name = newName.trim();
    const area = newArea.trim();
    const capacity = Number.parseInt(newCapacity.trim(), 10);

    if (!code || !name || !area || !Number.isFinite(capacity) || capacity < 1) {
      toast.warning(t('table_detail.table_form_invalid'));
      return;
    }

    GlobalLoading.show(t('table_detail.creating_table'));
    try {
      await guestApi.createTable({ code, name, area, capacity });
      toast.success(t('table_detail.created_table_success'));
      onClose();
      onCreated();
    } catch (error) {
      toast.error(normalizeApiError(error).message);
    } finally {
      GlobalLoading.hide();
    }
  }, [newArea, newCapacity, newCode, newName, onClose, onCreated, t]);

  return (
    <AppBottomSheet
      visible={visible}
      onClose={onClose}
      title={t('table_detail.add_table_title')}
      snapPoints={isTabletLandscape ? TABLE_SHEET_SNAP_LANDSCAPE : TABLE_SHEET_SNAP_PORTRAIT}>
      <View style={styles.sheetContent}>
        <View style={styles.sheetDualRow}>
          <AppTextInput
            label={t('table_detail.table_code_label')}
            value={newCode}
            onChangeText={setNewCode}
            placeholder="101, 201, V01..."
            autoCapitalize="characters"
            containerStyle={styles.sheetCodeCol}
          />
          <AppTextInput
            label={t('table_detail.capacity_label')}
            value={newCapacity}
            onChangeText={setNewCapacity}
            keyboardType="number-pad"
            placeholder="4"
            containerStyle={styles.sheetCapacityCol}
          />
        </View>

        {isTabletLandscape ? (
          <View style={styles.sheetDualRow}>
            <AppTextInput
              label={t('table_detail.table_name_label')}
              value={newName}
              onChangeText={setNewName}
              placeholder="Bàn 05 - Tầng 1"
              containerStyle={styles.sheetEqualCol}
            />
            <AppTextInput
              label={t('table_detail.area_input_label')}
              value={newArea}
              onChangeText={setNewArea}
              placeholder="Tầng 1"
              containerStyle={styles.sheetEqualCol}
            />
          </View>
        ) : (
          <>
            <AppTextInput
              label={t('table_detail.table_name_label')}
              value={newName}
              onChangeText={setNewName}
              placeholder="Bàn 05 - Tầng 1"
              containerStyle={styles.sheetInputCompact}
            />
            <AppTextInput
              label={t('table_detail.area_input_label')}
              value={newArea}
              onChangeText={setNewArea}
              placeholder="Tầng 1"
              containerStyle={styles.sheetInputCompact}
            />
          </>
        )}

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
                selected={newArea === floor.name}
                onPress={() => setNewArea(floor.name)}
              />
            ))}
          </ScrollView>
        </View>

        <AppButton title={t('table_detail.add_table_cta')} size="lg" onPress={handleCreateTable} />
      </View>
    </AppBottomSheet>
  );
};

export default memo(CreateTableSheet);
