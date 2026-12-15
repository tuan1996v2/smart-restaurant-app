import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Vibration } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Camera, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { type BarcodeResult } from '../types';

const BULK_DUPLICATE_COOLDOWN_MS = 1500;
const MAX_HISTORY_ITEMS = 200;

const mapExpoBarcodeResult = (item: BarcodeScanningResult): BarcodeResult => ({
  type: String(item.type),
  data: item.data,
  bounds: item.bounds?.size
    ? {
        width: item.bounds.size.width,
        height: item.bounds.size.height,
      }
    : undefined,
});

export const useQrScanner = () => {
  const { t } = useTranslation();
  const isFocused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();
  const [isScanning, setIsScanning] = useState(false);
  const [isBulkMode, setIsBulkMode] = useState(false);
  const [scannedData, setScannedData] = useState<BarcodeResult | null>(null);
  const [flashEnabled, setFlashEnabled] = useState(false);
  const [scanHistory, setScanHistory] = useState<BarcodeResult[]>([]);

  // Synchronous guards to prevent race conditions & 60fps duplicate callbacks
  const isScanningRef = useRef(false);
  const isBulkModeRef = useRef(false);
  const isRequestingPermissionRef = useRef(false);
  const recentScansRef = useRef<Map<string, number>>(new Map());

  const isCameraPermissionGranted = Boolean(permission?.granted);

  const checkCameraPermission = useCallback(async () => {
    if (isRequestingPermissionRef.current || permission?.granted) {
      return;
    }

    if (permission && !permission.canAskAgain) {
      Alert.alert(
        t('qr_scan.messages.permission_denied_title'),
        t('qr_scan.messages.permission_denied_msg'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          { text: t('qr_scan.open_settings'), onPress: () => Linking.openSettings() },
        ],
      );
      return;
    }

    isRequestingPermissionRef.current = true;
    try {
      const response = await requestPermission();
      if (response.granted) {
        Alert.alert(t('common.success'), t('qr_scan.messages.permission_granted'));
      } else {
        Alert.alert(
          t('qr_scan.messages.permission_denied_title'),
          t('qr_scan.messages.permission_denied_msg'),
          [
            { text: t('common.cancel'), style: 'cancel' },
            response.canAskAgain
              ? { text: t('qr_scan.messages.try_again'), onPress: checkCameraPermission }
              : { text: t('qr_scan.open_settings'), onPress: () => Linking.openSettings() },
          ],
        );
      }
    } catch (error) {
      console.error('Error checking camera permission:', error);
      Alert.alert('Error', 'Failed to check camera permission');
    } finally {
      isRequestingPermissionRef.current = false;
    }
  }, [permission, requestPermission, t]);

  const stopScanning = useCallback(() => {
    isScanningRef.current = false;
    setIsScanning(false);
    setFlashEnabled(false);
  }, []);

  const startScanning = useCallback(() => {
    recentScansRef.current.clear();
    isScanningRef.current = true;
    setIsScanning(true);
  }, []);

  const toggleBulkMode = useCallback(() => {
    setIsBulkMode(prev => {
      const next = !prev;
      isBulkModeRef.current = next;
      recentScansRef.current.clear();
      return next;
    });
  }, []);

  const handleBarcodeResults = useCallback((results: BarcodeResult[], fromGallery = false) => {
    if (results.length === 0) return;

    const firstResult = results[0];
    if (!firstResult) return;

    if (!fromGallery && isBulkModeRef.current) {
      const now = Date.now();
      const key = `${firstResult.type}:${firstResult.data}`;
      const lastScannedAt = recentScansRef.current.get(key) ?? 0;

      if (now - lastScannedAt < BULK_DUPLICATE_COOLDOWN_MS) {
        return;
      }
      recentScansRef.current.set(key, now);
    } else if (!fromGallery) {
      // Lock synchronously before state update so 60fps callbacks cannot duplicate
      isScanningRef.current = false;
      setIsScanning(false);
      setFlashEnabled(false);
    }

    try {
      Vibration.vibrate(50);
    } catch {
      // Ignore if device lacks vibrator or permission
    }
    setScannedData(firstResult);
    setScanHistory(prev => [firstResult, ...prev].slice(0, MAX_HISTORY_ITEMS));
  }, []);

  const handleBarcodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      if (!isScanningRef.current) return;
      handleBarcodeResults([mapExpoBarcodeResult(result)]);
    },
    [handleBarcodeResults],
  );

  const toggleFlashlight = useCallback(() => {
    setFlashEnabled(prev => !prev);
  }, []);

  const pickImage = useCallback(async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: false,
        quality: 1,
      });

      if (result.canceled) {
        return;
      }

      const uri = result.assets?.[0]?.uri;
      if (!uri) return;

      try {
        const barcodes = await Camera.scanFromURLAsync(uri);
        if (barcodes.length === 0) {
          Alert.alert(t('qr_scan.messages.no_qr_found'), t('qr_scan.messages.no_qr_found_msg'));
          return;
        }
        handleBarcodeResults(barcodes.map(mapExpoBarcodeResult), true);
      } catch (e) {
        console.error('Scan Error:', e);
        Alert.alert('Error', t('qr_scan.messages.scan_error'));
      }
    } catch (e) {
      console.error('Pick Image Error:', e);
    }
  }, [handleBarcodeResults, t]);

  const clearHistory = useCallback(() => {
    recentScansRef.current.clear();
    setScanHistory([]);
    setScannedData(null);
  }, []);

  // Auto-stop camera & flash when leaving screen
  useEffect(() => {
    if (!isFocused && isScanningRef.current) {
      stopScanning();
    }
  }, [isFocused, stopScanning]);

  // Auto-stop camera & flash when app goes to background
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState !== 'active' && isScanningRef.current) {
        stopScanning();
      }
    });
    return () => subscription.remove();
  }, [stopScanning]);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      checkCameraPermission();
    }
  }, [permission, checkCameraPermission]);

  return {
    isCameraPermissionGranted,
    isScanning: isScanning && isFocused,
    isBulkMode,
    scannedData,
    flashEnabled,
    scanHistory,
    startScanning,
    stopScanning,
    toggleBulkMode,
    toggleFlashlight,
    pickImage,
    clearHistory,
    checkCameraPermission,
    handleBarcodeScanned,
  };
};
