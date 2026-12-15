import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  ActivityIndicator,
  AppState,
  Keyboard,
  Linking,
  PermissionsAndroid,
  Platform,
  ScrollView,
  Text,
  type TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import * as Clipboard from 'expo-clipboard';
import AppPress from '@/components/ui/appPress/AppPress';
import AppScreen from '@/components/ui/appScreen/AppScreen';
import AppInputSearch from '@/components/ui/appTextInput/AppInputSearch';
import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';
import NavigationService from '@/navigation/NavigationService';
import { publicStorage } from '@/storage/mmkv';
import { useThemeStore } from '@/store/useThemeStore';
import { ThemeTokens } from '@/theme/Colors';
import { vs } from '@/theme/Responsive';
import { useStyles } from '@/theme/useStyles';
import { hapticFeedback } from '@/utils/haptics';
import { buildLeafletHtml } from './leafletHtml';
import createStyles from './MapScreen.styles';
import {
  buildExternalMapUrl,
  fetchRoute,
  formatDistance,
  formatDuration,
  haversineDistanceMeters,
  reverseGeocode,
  searchPlaces,
  type LatLng,
  type MapPlace,
  type RouteResult,
  type TravelMode,
} from './mapService';

type PinSlot = 'A' | 'B';
type MapLayer = 'satellite' | 'esri' | 'osm';
type GpsStatus =
  | 'unknown'
  | 'ready'
  | 'locating'
  | 'permission_denied'
  | 'blocked_in_settings'
  | 'location_off'
  | 'timeout';

interface PinPoint extends LatLng {
  name: string;
  address: string;
}

interface MyLocationPoint extends LatLng {
  accuracy: number;
}

const DEFAULT_CENTER: LatLng = { lat: 21.028511, lng: 105.854165 }; // Hồ Gươm, Hà Nội
const GPS_GRANTED_STORAGE_KEY = '@map_gps_granted';
const LOCATE_TIMEOUT_MS = 16000;
const MAP_LOAD_TIMEOUT_MS = 12000;

const MAP_LAYERS: { key: MapLayer; label: string }[] = [
  { key: 'satellite', label: 'Vệ tinh' },
  { key: 'esri', label: 'Đường phố' },
  { key: 'osm', label: 'OSM' },
];

const PRESETS = [
  {
    label: 'HN: Hồ Gươm → Lăng Bác',
    a: { lat: 21.028511, lng: 105.854165, name: 'Hồ Hoàn Kiếm', address: 'Hoàn Kiếm, Hà Nội' },
    b: { lat: 21.036897, lng: 105.834667, name: 'Lăng Chủ tịch', address: 'Ba Đình, Hà Nội' },
  },
  {
    label: 'HCM: Bến Thành → Landmark 81',
    a: { lat: 10.772517, lng: 106.698021, name: 'Chợ Bến Thành', address: 'Quận 1, TP.HCM' },
    b: { lat: 10.795047, lng: 106.721853, name: 'Landmark 81', address: 'Bình Thạnh, TP.HCM' },
  },
];

const TRAVEL_MODES: { key: TravelMode; label: string }[] = [
  { key: 'driving', label: 'Ô tô' },
  { key: 'cycling', label: 'Xe đạp' },
  { key: 'foot', label: 'Đi bộ' },
];

const hasAndroidLocationPermission = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return true;
  const [fine, coarse] = await Promise.all([
    PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION),
    PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION),
  ]);
  return fine || coarse;
};

const MapScreen = () => {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const mode = useThemeStore(state => state.mode);
  const showAlert = useAlertStore(state => state.showAlert);
  const isDark = mode === 'dark';
  const theme = ThemeTokens[mode] || ThemeTokens.light;

  const webViewRef = useRef<WebView<Record<string, unknown>>>(null);
  const searchInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const mapReadyRef = useRef(false);
  const pendingGpsRetryOnActiveRef = useRef(false);
  const isPermissionFlowActiveRef = useRef(false);
  const pendingLocateOnReadyRef = useRef<'none' | 'interactive' | 'silent'>('none');
  const locateWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mapWatchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const appStateRef = useRef<string>(AppState.currentState ?? 'active');

  const [activeSlot, setActiveSlot] = useState<PinSlot>('A');
  const [travelMode, setTravelMode] = useState<TravelMode>('driving');
  const [mapLayer, setMapLayer] = useState<MapLayer>('satellite');
  const [pinA, setPinA] = useState<PinPoint | null>(null);
  const [pinB, setPinB] = useState<PinPoint | null>(null);
  const [myLocation, setMyLocation] = useState<MyLocationPoint | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [isRouting, setIsRouting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('unknown');
  const [isBannerDismissed, setIsBannerDismissed] = useState(false);
  const [isSheetExpanded, setIsSheetExpanded] = useState(true);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapLoadError, setMapLoadError] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchNonce, setSearchNonce] = useState(0);
  const [searchResults, setSearchResults] = useState<MapPlace[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState<'idle' | 'empty' | 'error'>('idle');
  const [searchDiag, setSearchDiag] = useState('');

  const pinARef = useRef<PinPoint | null>(null);
  pinARef.current = pinA;
  const pinBRef = useRef<PinPoint | null>(null);
  pinBRef.current = pinB;
  const myLocationRef = useRef<MyLocationPoint | null>(null);
  myLocationRef.current = myLocation;
  const gpsStatusRef = useRef<GpsStatus>('unknown');
  gpsStatusRef.current = gpsStatus;
  const mapLayerRef = useRef<MapLayer>('satellite');
  mapLayerRef.current = mapLayer;
  const activeSlotRef = useRef<PinSlot>('A');
  activeSlotRef.current = activeSlot;

  const dismissKeyboard = useCallback(() => {
    searchInputRef.current?.blur();
    Keyboard.dismiss();
  }, []);

  const clearLocateWatchdog = useCallback(() => {
    if (locateWatchdogRef.current) {
      clearTimeout(locateWatchdogRef.current);
      locateWatchdogRef.current = null;
    }
  }, []);

  const topOverlayInsetStyle = useMemo(() => ({ paddingTop: insets.top + vs(8) }), [insets.top]);
  const bottomInsetStyle = useMemo(
    () => ({ paddingBottom: Math.max(insets.bottom, vs(10)) }),
    [insets.bottom],
  );

  const initialHtml = useMemo(
    () => buildLeafletHtml(DEFAULT_CENTER.lat, DEFAULT_CENTER.lng, isDark),
    // Chỉ tạo HTML 1 lần (hoặc khi người dùng bấm reload); theme đổi qua __MAP_API__.setTheme
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reloadNonce],
  );

  const inject = useCallback((script: string) => {
    if (!mapReadyRef.current) return;
    webViewRef.current?.injectJavaScript(`${script}; true;`);
  }, []);

  // Watchdog chống treo trắng nếu mạng offline khi tải Leaflet CDN
  useEffect(() => {
    mapReadyRef.current = false;
    setIsMapLoaded(false);
    setMapLoadError(false);

    if (mapWatchdogRef.current) {
      clearTimeout(mapWatchdogRef.current);
    }
    mapWatchdogRef.current = setTimeout(() => {
      if (!mapReadyRef.current) {
        setMapLoadError(true);
      }
    }, MAP_LOAD_TIMEOUT_MS);

    return () => {
      if (mapWatchdogRef.current) {
        clearTimeout(mapWatchdogRef.current);
        mapWatchdogRef.current = null;
      }
      clearLocateWatchdog();
    };
  }, [reloadNonce, clearLocateWatchdog]);

  // Đồng bộ Dark / Light tile tức thì không reload WebView
  useEffect(() => {
    inject(`window.__MAP_API__ && window.__MAP_API__.setTheme(${isDark ? 'true' : 'false'})`);
  }, [isDark, inject]);

  // Mở Cài đặt Quyền Ứng dụng & đánh dấu tự thử lại khi quay về
  const openAppSettings = useCallback(() => {
    pendingGpsRetryOnActiveRef.current = true;
    Linking.openSettings().catch(() => {
      pendingGpsRetryOnActiveRef.current = false;
      toast.error('Không thể mở Cài đặt ứng dụng.');
    });
  }, []);

  // Mở thẳng màn Bật GPS / Location Service của hệ điều hành
  const openDeviceLocationSettings = useCallback(() => {
    pendingGpsRetryOnActiveRef.current = true;
    if (Platform.OS === 'android') {
      Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(() => {
        Linking.openSettings().catch(() => {
          pendingGpsRetryOnActiveRef.current = false;
          toast.error('Không thể mở Cài đặt vị trí.');
        });
      });
      return;
    }
    Linking.openSettings().catch(() => {
      pendingGpsRetryOnActiveRef.current = false;
      toast.error('Không thể mở Cài đặt hệ thống.');
    });
  }, []);

  // Gọi JS định vị kèm watchdog an toàn nếu hệ thống im lặng
  const invokeWebViewLocate = useCallback(
    (silent: boolean) => {
      if (!mapReadyRef.current) {
        pendingLocateOnReadyRef.current = silent ? 'silent' : 'interactive';
        if (!silent) {
          setIsLocating(true);
        }
        return;
      }

      clearLocateWatchdog();
      if (!silent) {
        setIsLocating(true);
        setGpsStatus('locating');
      }

      locateWatchdogRef.current = setTimeout(() => {
        setIsLocating(false);
        if (!silent) {
          setGpsStatus('timeout');
          setIsBannerDismissed(false);
          showAlert({
            title: 'Quá thời gian chờ GPS',
            content:
              'Không nhận được phản hồi từ bộ định vị. Hãy kiểm tra xem GPS thiết bị đã bật chưa hoặc thử di chuyển ra khu vực thoáng hơn.',
            buttons: [
              { text: 'Mở Cài đặt GPS', style: 'default', onPress: openDeviceLocationSettings },
              {
                text: 'Thử lại',
                style: 'default',
                onPress: () => invokeWebViewLocate(false),
              },
              { text: 'Đóng', style: 'cancel', onPress: () => {} },
            ],
          });
        }
      }, LOCATE_TIMEOUT_MS);

      inject(`window.__MAP_API__ && window.__MAP_API__.locateMe(${silent ? 'true' : 'false'})`);
    },
    [clearLocateWatchdog, inject, openDeviceLocationSettings, showAlert],
  );

  const showBlockedPermissionDialog = useCallback(() => {
    setGpsStatus('blocked_in_settings');
    setIsBannerDismissed(false);
    showAlert({
      title: 'Cần cấp quyền Vị trí trong Cài đặt',
      content:
        'Bạn đã từ chối quyền truy cập GPS. Vui lòng vào Cài đặt ứng dụng → Quyền → Vị trí (Location) và chọn "Cho phép khi dùng ứng dụng", sau đó quay lại đây.',
      buttons: [
        { text: 'Để sau', style: 'cancel', onPress: () => {} },
        { text: 'Mở Cài đặt App', style: 'default', onPress: openAppSettings },
      ],
    });
  }, [openAppSettings, showAlert]);

  const showLocationOffDialog = useCallback(() => {
    setGpsStatus('location_off');
    setIsBannerDismissed(false);
    showAlert({
      title: 'GPS / Dịch vụ vị trí đang tắt',
      content:
        'Ứng dụng đã có quyền nhưng công tắc GPS (Vị trí) trên điện thoại đang tắt hoặc không có tín hiệu. Hãy bật GPS để định vị vị trí của bạn.',
      buttons: [
        { text: 'Mở Cài đặt GPS', style: 'default', onPress: openDeviceLocationSettings },
        { text: 'Thử lại', style: 'default', onPress: () => invokeWebViewLocate(false) },
        { text: 'Đóng', style: 'cancel', onPress: () => {} },
      ],
    });
  }, [invokeWebViewLocate, openDeviceLocationSettings, showAlert]);

  // Flow xin quyền trực tiếp bằng hộp thoại mặc định của Android / iOS (chống gọi chồng)
  const requestPermissionAndLocate = useCallback(async () => {
    if (isPermissionFlowActiveRef.current) return;
    isPermissionFlowActiveRef.current = true;
    try {
      if (Platform.OS === 'android') {
        const alreadyGranted = await hasAndroidLocationPermission();
        if (!alreadyGranted) {
          const results = await PermissionsAndroid.requestMultiple([
            PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
            PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
          ]);
          const fineRes = results[PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
          const coarseRes = results[PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION];
          const isGranted =
            fineRes === PermissionsAndroid.RESULTS.GRANTED ||
            coarseRes === PermissionsAndroid.RESULTS.GRANTED;

          if (!isGranted) {
            setIsLocating(false);
            const neverAskAgain =
              fineRes === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ||
              coarseRes === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
            if (neverAskAgain) {
              showBlockedPermissionDialog();
            } else {
              setGpsStatus('permission_denied');
              setIsBannerDismissed(false);
              toast.warning('Bạn chưa cấp quyền GPS cho bản đồ.');
            }
            return;
          }
        }
      }
      invokeWebViewLocate(false);
    } catch {
      setIsLocating(false);
      toast.error('Không thể khởi tạo yêu cầu quyền GPS.');
    } finally {
      isPermissionFlowActiveRef.current = false;
    }
  }, [invokeWebViewLocate, showBlockedPermissionDialog]);

  // Nút ◎ "Vị trí của tôi": gọi thẳng dialog mặc định của hệ thống, nếu bị chặn vĩnh viễn mới mở Cài đặt
  const handleLocateMe = useCallback(async () => {
    if (isPermissionFlowActiveRef.current) return;
    dismissKeyboard();
    hapticFeedback.selection();

    if (gpsStatusRef.current === 'blocked_in_settings') {
      if (Platform.OS === 'android') {
        const granted = await hasAndroidLocationPermission();
        if (!granted) {
          showBlockedPermissionDialog();
          return;
        }
      } else {
        showBlockedPermissionDialog();
        return;
      }
    }

    void requestPermissionAndLocate();
  }, [dismissKeyboard, requestPermissionAndLocate, showBlockedPermissionDialog]);

  // Tự động kiểm tra lại & định vị ngay khi user từ App Settings / GPS Settings quay lại app
  useEffect(() => {
    const subscription = AppState.addEventListener('change', async nextState => {
      const wasInactive =
        appStateRef.current === 'background' || appStateRef.current === 'inactive';
      appStateRef.current = nextState;

      if (wasInactive && nextState === 'active') {
        // Bỏ qua sự kiện inactive -> active sinh ra bởi chính popup xin quyền hệ thống
        if (isPermissionFlowActiveRef.current) return;

        const shouldRetryInteractive = pendingGpsRetryOnActiveRef.current;
        pendingGpsRetryOnActiveRef.current = false;

        if (Platform.OS === 'android') {
          const granted = await hasAndroidLocationPermission();
          if (granted) {
            if (
              shouldRetryInteractive ||
              gpsStatusRef.current === 'blocked_in_settings' ||
              gpsStatusRef.current === 'permission_denied' ||
              gpsStatusRef.current === 'location_off'
            ) {
              setGpsStatus('ready');
              setIsBannerDismissed(false);
              invokeWebViewLocate(!shouldRetryInteractive);
            }
          } else if (shouldRetryInteractive) {
            setGpsStatus('blocked_in_settings');
            toast.warning('Quyền GPS vẫn chưa được bật trong Cài đặt.');
          }
          return;
        }

        if (shouldRetryInteractive) {
          invokeWebViewLocate(false);
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [invokeWebViewLocate]);

  // Debounced parallel search với Nominatim / Photon / Open-Meteo (Free)
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setSearchStatus('idle');
      setSearchDiag('');
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    setSearchStatus('idle');

    const timer = setTimeout(async () => {
      try {
        const bias = pinARef.current ?? myLocationRef.current ?? DEFAULT_CENTER;
        const res = await searchPlaces(q, bias, controller.signal);
        if (!controller.signal.aborted) {
          setSearchResults(res.places);
          setSearchDiag(res.errorSummary ?? '');
          if (res.places.length > 0) {
            setSearchStatus('idle');
          } else {
            setSearchStatus(res.allFailed ? 'error' : 'empty');
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setSearchResults([]);
          setSearchDiag(err instanceof Error ? err.message : 'Network error');
          setSearchStatus('error');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, searchNonce]);

  // Tự động gọi OSRM vẽ tuyến đường khi có đủ điểm A và B
  useEffect(() => {
    if (!pinA || !pinB) {
      setRoute(null);
      inject('window.__MAP_API__ && window.__MAP_API__.clearRoute()');
      return;
    }

    const controller = new AbortController();
    setIsRouting(true);

    fetchRoute(pinA, pinB, travelMode, controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        setRoute(result);
        const straight = [
          [pinA.lat, pinA.lng],
          [pinB.lat, pinB.lng],
        ];
        if (result) {
          inject(
            `window.__MAP_API__ && window.__MAP_API__.drawRoute(${JSON.stringify(
              result.coordinates,
            )}, ${JSON.stringify(straight)})`,
          );
        } else {
          inject(
            `window.__MAP_API__ && window.__MAP_API__.drawRoute([], ${JSON.stringify(straight)})`,
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setRoute(null);
          const straight = [
            [pinA.lat, pinA.lng],
            [pinB.lat, pinB.lng],
          ];
          inject(
            `window.__MAP_API__ && window.__MAP_API__.drawRoute([], ${JSON.stringify(straight)})`,
          );
          toast.warning('Không tìm được tuyến đường OSRM, đang hiển thị khoảng cách chim bay.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsRouting(false);
      });

    return () => controller.abort();
  }, [pinA, pinB, travelMode, inject]);

  const placePin = useCallback(
    async (slot: PinSlot, coord: LatLng, presetInfo?: { name: string; address: string }) => {
      const setter = slot === 'A' ? setPinA : setPinB;
      const initialName = presetInfo?.name ?? 'Đang lấy tên địa điểm...';
      const initialAddress =
        presetInfo?.address ?? `${coord.lat.toFixed(5)}, ${coord.lng.toFixed(5)}`;

      setter({ ...coord, name: initialName, address: initialAddress });
      inject(
        `window.__MAP_API__ && window.__MAP_API__.setMarker(${JSON.stringify(slot)}, ${
          coord.lat
        }, ${coord.lng}, ${JSON.stringify(initialName)})`,
      );

      if (!presetInfo) {
        const geo = await reverseGeocode(coord);
        setter({ ...coord, name: geo.name, address: geo.address });
        inject(
          `window.__MAP_API__ && window.__MAP_API__.setMarker(${JSON.stringify(slot)}, ${
            coord.lat
          }, ${coord.lng}, ${JSON.stringify(geo.name)})`,
        );
      }
    },
    [inject],
  );

  const handleSelectPlace = useCallback(
    (place: MapPlace) => {
      dismissKeyboard();
      setSearchQuery('');
      setSearchResults([]);
      hapticFeedback.selection();
      const slot = activeSlotRef.current;
      placePin(
        slot,
        { lat: place.lat, lng: place.lng },
        { name: place.name, address: place.address },
      );
      inject(`window.__MAP_API__ && window.__MAP_API__.flyTo(${place.lat}, ${place.lng}, 16)`);
      if (slot === 'A' && !pinBRef.current) {
        setActiveSlot('B');
      }
    },
    [dismissKeyboard, placePin, inject],
  );

  const handleApplyPreset = useCallback(
    (preset: (typeof PRESETS)[number]) => {
      dismissKeyboard();
      hapticFeedback.selection();
      placePin('A', { lat: preset.a.lat, lng: preset.a.lng }, preset.a);
      placePin('B', { lat: preset.b.lat, lng: preset.b.lng }, preset.b);
    },
    [dismissKeyboard, placePin],
  );

  const handleSelectLayer = useCallback(
    (layer: MapLayer) => {
      dismissKeyboard();
      hapticFeedback.selection();
      setMapLayer(layer);
      inject(`window.__MAP_API__ && window.__MAP_API__.setMapLayer(${JSON.stringify(layer)})`);
    },
    [dismissKeyboard, inject],
  );

  const handleSwapPins = useCallback(() => {
    const a = pinARef.current;
    const b = pinBRef.current;
    if (!a && !b) return;
    dismissKeyboard();
    hapticFeedback.selection();

    if (a && b) {
      setPinA(b);
      setPinB(a);
      inject(
        `window.__MAP_API__ && (window.__MAP_API__.setMarker("A", ${b.lat}, ${
          b.lng
        }, ${JSON.stringify(b.name)}), window.__MAP_API__.setMarker("B", ${a.lat}, ${
          a.lng
        }, ${JSON.stringify(a.name)}))`,
      );
    } else if (a && !b) {
      setPinA(null);
      setPinB(a);
      setActiveSlot('A');
      inject(
        `window.__MAP_API__ && (window.__MAP_API__.removeMarker("A"), window.__MAP_API__.setMarker("B", ${
          a.lat
        }, ${a.lng}, ${JSON.stringify(a.name)}))`,
      );
    } else if (!a && b) {
      setPinB(null);
      setPinA(b);
      setActiveSlot('B');
      inject(
        `window.__MAP_API__ && (window.__MAP_API__.removeMarker("B"), window.__MAP_API__.setMarker("A", ${
          b.lat
        }, ${b.lng}, ${JSON.stringify(b.name)}))`,
      );
    }
  }, [dismissKeyboard, inject]);

  const handleRemovePin = useCallback(
    (slot: PinSlot) => {
      hapticFeedback.light();
      if (slot === 'A') {
        setPinA(null);
        setActiveSlot('A');
      } else {
        setPinB(null);
        setActiveSlot('B');
      }
      inject(`window.__MAP_API__ && window.__MAP_API__.removeMarker(${JSON.stringify(slot)})`);
    },
    [inject],
  );

  const handleReset = useCallback(() => {
    dismissKeyboard();
    hapticFeedback.light();
    setPinA(null);
    setPinB(null);
    setRoute(null);
    setActiveSlot('A');
    setIsSheetExpanded(true);
    inject(
      'window.__MAP_API__ && (window.__MAP_API__.removeMarker("A"), window.__MAP_API__.removeMarker("B"), window.__MAP_API__.clearRoute())',
    );
  }, [dismissKeyboard, inject]);

  const handleCopyCoords = useCallback(async (slot: PinSlot, pin: PinPoint) => {
    const text = `${pin.lat.toFixed(6)}, ${pin.lng.toFixed(6)}`;
    await Clipboard.setStringAsync(text);
    hapticFeedback.success();
    toast.success(`Đã sao chép toạ độ điểm ${slot}: ${text}`);
  }, []);

  const handleFocusPin = useCallback(
    (slot: PinSlot, pin: PinPoint) => {
      dismissKeyboard();
      setActiveSlot(slot);
      inject(`window.__MAP_API__ && window.__MAP_API__.flyTo(${pin.lat}, ${pin.lng}, 16)`);
    },
    [dismissKeyboard, inject],
  );

  const handleOpenExternalMaps = useCallback(() => {
    const url = buildExternalMapUrl(pinARef.current, pinBRef.current, travelMode);
    if (!url) return;
    hapticFeedback.selection();
    Linking.openURL(url).catch(() => {
      toast.error('Không tìm thấy ứng dụng Bản đồ ngoài.');
    });
  }, [travelMode]);

  const handleReloadMap = useCallback(() => {
    setMapLoadError(false);
    setIsMapLoaded(false);
    setReloadNonce(n => n + 1);
  }, []);

  const handleRetrySearch = useCallback(() => {
    setSearchNonce(n => n + 1);
  }, []);

  const handleWebViewMessage = useCallback(
    async (event: WebViewMessageEvent) => {
      try {
        const msg = JSON.parse(event.nativeEvent.data) as {
          type: string;
          slot?: PinSlot;
          layer?: MapLayer;
          lat?: number;
          lng?: number;
          accuracy?: number;
          code?: number;
          silent?: boolean;
        };

        if (msg.type === 'MAP_LIB_ERR') {
          if (mapWatchdogRef.current) {
            clearTimeout(mapWatchdogRef.current);
            mapWatchdogRef.current = null;
          }
          setMapLoadError(true);
          return;
        }

        if (msg.type === 'MAP_READY') {
          mapReadyRef.current = true;
          if (mapWatchdogRef.current) {
            clearTimeout(mapWatchdogRef.current);
            mapWatchdogRef.current = null;
          }
          setIsMapLoaded(true);
          setMapLoadError(false);
          inject(`window.__MAP_API__ && window.__MAP_API__.setTheme(${isDark ? 'true' : 'false'})`);
          inject(
            `window.__MAP_API__ && window.__MAP_API__.setMapLayer(${JSON.stringify(
              mapLayerRef.current,
            )})`,
          );

          // Khôi phục vị trí hoặc chạy silent locate nếu đã có quyền từ trước
          if (pendingLocateOnReadyRef.current !== 'none') {
            const isSilent = pendingLocateOnReadyRef.current === 'silent';
            pendingLocateOnReadyRef.current = 'none';
            invokeWebViewLocate(isSilent);
            return;
          }

          if (Platform.OS === 'android') {
            const granted = await hasAndroidLocationPermission();
            if (granted) {
              invokeWebViewLocate(true);
            }
          } else if (publicStorage.getBoolean(GPS_GRANTED_STORAGE_KEY)) {
            invokeWebViewLocate(true);
          }
          return;
        }

        if (msg.type === 'TILE_FALLBACK' && msg.layer) {
          setMapLayer(msg.layer);
          toast.warning('Lớp bản đồ hiện tại đang chậm, đã tự chuyển sang OpenStreetMap.');
          return;
        }

        if (msg.type === 'MAP_INTERACT' || msg.type === 'MARKER_CLICK') {
          dismissKeyboard();
          return;
        }

        if (msg.type === 'GEO_OK' && msg.lat != null && msg.lng != null) {
          clearLocateWatchdog();
          setIsLocating(false);
          setGpsStatus('ready');
          setIsBannerDismissed(false);
          publicStorage.setBoolean(GPS_GRANTED_STORAGE_KEY, true);

          const acc = Math.round(msg.accuracy ?? 35);
          setMyLocation({ lat: msg.lat, lng: msg.lng, accuracy: acc });

          if (!msg.silent) {
            hapticFeedback.success();
            const targetSlot: PinSlot = pinARef.current ? activeSlotRef.current : 'A';
            placePin(targetSlot, { lat: msg.lat, lng: msg.lng });
            if (targetSlot === 'A' && !pinBRef.current) {
              setActiveSlot('B');
            }
          }
          return;
        }

        if (msg.type === 'GEO_ERR') {
          clearLocateWatchdog();
          setIsLocating(false);
          const errCode = msg.code ?? 0;

          if (msg.silent) {
            // Silent check lúc mở màn: chỉ hiện badge nhẹ, không bung modal làm phiền user
            if (errCode === 1) {
              setGpsStatus('blocked_in_settings');
            } else if (errCode === 2) {
              setGpsStatus('location_off');
            }
            return;
          }

          if (errCode === 1) {
            if (Platform.OS === 'android') {
              const granted = await hasAndroidLocationPermission();
              if (!granted) {
                showBlockedPermissionDialog();
                return;
              }
              // Nếu App đã cấp quyền nhưng WebView vẫn báo code 1 -> GPS hệ thống đang tắt
              showLocationOffDialog();
            } else {
              showBlockedPermissionDialog();
            }
            return;
          }

          if (errCode === 2) {
            showLocationOffDialog();
            return;
          }

          setGpsStatus('timeout');
          setIsBannerDismissed(false);
          showAlert({
            title: 'Chưa bắt được tín hiệu GPS',
            content:
              'Thiết bị mất quá lâu để lấy toạ độ (có thể do đang ở trong nhà kín). Bạn có thể thử lại hoặc chạm trực tiếp lên bản đồ để đặt ghim.',
            buttons: [
              { text: 'Mở Cài đặt GPS', style: 'default', onPress: openDeviceLocationSettings },
              { text: 'Thử lại', style: 'default', onPress: () => invokeWebViewLocate(false) },
              { text: 'Đóng', style: 'cancel', onPress: () => {} },
            ],
          });
          return;
        }

        if (msg.type === 'MAP_CLICK' && msg.lat != null && msg.lng != null) {
          dismissKeyboard();
          hapticFeedback.light();
          const slot = activeSlotRef.current;
          placePin(slot, { lat: msg.lat, lng: msg.lng });
          if (slot === 'A' && !pinBRef.current) {
            setActiveSlot('B');
          }
          return;
        }

        if (msg.type === 'MARKER_DRAG' && msg.slot && msg.lat != null && msg.lng != null) {
          dismissKeyboard();
          hapticFeedback.selection();
          placePin(msg.slot, { lat: msg.lat, lng: msg.lng });
        }
      } catch {
        // Ignore malformed messages
      }
    },
    [
      clearLocateWatchdog,
      dismissKeyboard,
      inject,
      invokeWebViewLocate,
      isDark,
      openDeviceLocationSettings,
      placePin,
      showAlert,
      showBlockedPermissionDialog,
      showLocationOffDialog,
    ],
  );

  const straightMeters = useMemo(() => {
    if (!pinA || !pinB) return 0;
    return haversineDistanceMeters(pinA, pinB);
  }, [pinA, pinB]);

  const showDropdown =
    searchQuery.trim().length >= 2 &&
    (isSearching || searchResults.length > 0 || searchStatus !== 'idle');

  const hasGpsWarning =
    gpsStatus === 'permission_denied' ||
    gpsStatus === 'blocked_in_settings' ||
    gpsStatus === 'location_off' ||
    gpsStatus === 'timeout';

  const showGpsBanner = hasGpsWarning && !isBannerDismissed && !showDropdown;

  const gpsBannerInfo = useMemo(() => {
    switch (gpsStatus) {
      case 'blocked_in_settings':
        return {
          title: 'Quyền Vị trí bị tắt trong Cài đặt App',
          sub: 'Bật lại quyền Location để tự động tìm đường quanh bạn',
          cta: 'Cài đặt App',
          onPress: openAppSettings,
        };
      case 'location_off':
        return {
          title: 'GPS / Vị trí trên máy đang tắt',
          sub: 'Hãy bật Location trên điện thoại để định vị chính xác',
          cta: 'Bật GPS',
          onPress: openDeviceLocationSettings,
        };
      case 'permission_denied':
        return {
          title: 'Chưa có quyền truy cập Vị trí',
          sub: 'Cấp quyền GPS để sử dụng nút Vị trí của tôi (◎)',
          cta: 'Cấp quyền',
          onPress: handleLocateMe,
        };
      case 'timeout':
        return {
          title: 'Tín hiệu GPS yếu / Quá thời gian',
          sub: 'Di chuyển ra nơi thoáng hoặc nhấn thử lại định vị',
          cta: 'Thử lại',
          onPress: () => invokeWebViewLocate(false),
        };
      default:
        return null;
    }
  }, [gpsStatus, handleLocateMe, invokeWebViewLocate, openAppSettings, openDeviceLocationSettings]);

  const searchBiasPoint = pinA ?? myLocation ?? null;

  return (
    <AppScreen edges={[]} backgroundColor={theme.background}>
      <View style={styles.root} onTouchStart={dismissKeyboard}>
        {/* Full-Screen Interactive Map (Mặc định Vệ tinh Hybrid 100% Free) */}
        <WebView<Record<string, unknown>>
          key={reloadNonce}
          ref={webViewRef}
          source={{ html: initialHtml, baseUrl: 'https://tuancore.app/' }}
          style={styles.webview}
          onMessage={handleWebViewMessage}
          onError={() => setMapLoadError(true)}
          onHttpError={e => {
            if (e.nativeEvent.statusCode >= 500) {
              setMapLoadError(true);
            }
          }}
          javaScriptEnabled
          domStorageEnabled
          geolocationEnabled
          originWhitelist={['*']}
        />

        {/* Overlay Loading / Offline Error Fallback cho WebView Map */}
        {(!isMapLoaded || mapLoadError) && (
          <View style={styles.mapOverlayCenter}>
            {mapLoadError ? (
              <>
                <Text style={styles.mapOverlayTitle}>Không thể tải bản đồ tương tác</Text>
                <Text style={styles.mapOverlaySub}>
                  Vui lòng kiểm tra kết nối Internet (Wi-Fi / 4G) để tải dữ liệu bản đồ vệ tinh.
                </Text>
                <AppPress style={styles.retryBtn} onPress={handleReloadMap}>
                  <Text style={styles.retryBtnText}>Tải lại bản đồ</Text>
                </AppPress>
              </>
            ) : (
              <>
                <ActivityIndicator size="large" color={theme.primary} />
                <Text style={styles.mapOverlaySub}>Đang khởi tạo bản đồ vệ tinh...</Text>
              </>
            )}
          </View>
        )}

        {/* Floating Top Search Bar + Quick Action Pills + GPS Recovery Banner */}
        <View style={[styles.topOverlay, topOverlayInsetStyle]} pointerEvents="box-none">
          <View style={styles.searchRow}>
            <AppPress style={styles.backBtn} onPress={NavigationService.back}>
              <Text style={styles.backBtnText}>←</Text>
            </AppPress>
            <AppInputSearch
              ref={searchInputRef}
              containerStyle={styles.searchInputWrap}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={`Tìm điểm ${activeSlot} (vd: Cầu Giấy, 21.02,105.85)...`}
              returnKeyType="search"
              onSubmitEditing={dismissKeyboard}
            />
          </View>

          {showDropdown ? (
            <View style={styles.dropdown}>
              {isSearching ? (
                <View style={styles.dropdownItem}>
                  <ActivityIndicator size="small" color={theme.primary} />
                </View>
              ) : searchResults.length > 0 ? (
                <ScrollView keyboardShouldPersistTaps="handled">
                  {searchResults.map(place => {
                    const approxDist = searchBiasPoint
                      ? formatDistance(haversineDistanceMeters(searchBiasPoint, place))
                      : null;
                    return (
                      <AppPress
                        key={place.id}
                        style={styles.dropdownItem}
                        onPress={() => handleSelectPlace(place)}>
                        <View style={styles.dropdownRowTop}>
                          <Text style={styles.dropdownTitleFlex} numberOfLines={1}>
                            {place.name}
                          </Text>
                          {approxDist ? (
                            <Text style={styles.dropdownDistance}>~{approxDist}</Text>
                          ) : null}
                        </View>
                        <Text style={styles.dropdownSub} numberOfLines={1}>
                          {place.address}
                        </Text>
                      </AppPress>
                    );
                  })}
                </ScrollView>
              ) : (
                <View style={styles.dropdownItem}>
                  <Text style={styles.dropdownTitle}>
                    {searchStatus === 'error'
                      ? 'Không kết nối được dịch vụ tìm kiếm.'
                      : 'Không tìm thấy địa điểm phù hợp.'}
                  </Text>
                  {Boolean(searchDiag) && (
                    <Text style={styles.dropdownSub} numberOfLines={2}>
                      {searchDiag}
                    </Text>
                  )}
                  {searchStatus === 'error' && (
                    <AppPress style={styles.retryBtn} onPress={handleRetrySearch}>
                      <Text style={styles.retryBtnText}>Thử tìm lại</Text>
                    </AppPress>
                  )}
                </View>
              )}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={styles.chipsScroll}
              contentContainerStyle={styles.chipsContent}>
              <AppPress
                style={[styles.chip, activeSlot === 'A' && styles.chipActiveA]}
                onPress={() => setActiveSlot('A')}>
                <View style={styles.dotA} />
                <Text style={[styles.chipText, activeSlot === 'A' && styles.chipTextActiveA]}>
                  Ghim A
                </Text>
              </AppPress>
              <AppPress
                style={[styles.chip, activeSlot === 'B' && styles.chipActiveB]}
                onPress={() => setActiveSlot('B')}>
                <View style={styles.dotB} />
                <Text style={[styles.chipText, activeSlot === 'B' && styles.chipTextActiveB]}>
                  Ghim B
                </Text>
              </AppPress>
              {MAP_LAYERS.map(layer => {
                const active = mapLayer === layer.key;
                return (
                  <AppPress
                    key={layer.key}
                    style={[styles.chip, active && styles.chipActivePrimary]}
                    onPress={() => handleSelectLayer(layer.key)}>
                    <Text style={[styles.chipText, active && styles.chipTextActiveLight]}>
                      {layer.label}
                    </Text>
                  </AppPress>
                );
              })}
              {PRESETS.map(p => (
                <AppPress key={p.label} style={styles.chip} onPress={() => handleApplyPreset(p)}>
                  <Text style={styles.chipText}>{p.label}</Text>
                </AppPress>
              ))}
            </ScrollView>
          )}

          {showGpsBanner && gpsBannerInfo && (
            <View style={styles.gpsBanner}>
              <View style={styles.gpsBannerDot} />
              <View style={styles.gpsBannerTextWrap}>
                <Text style={styles.gpsBannerTitle} numberOfLines={1}>
                  {gpsBannerInfo.title}
                </Text>
                <Text style={styles.gpsBannerSub} numberOfLines={1}>
                  {gpsBannerInfo.sub}
                </Text>
              </View>
              <AppPress style={styles.gpsBannerActionBtn} onPress={gpsBannerInfo.onPress}>
                <Text style={styles.gpsBannerActionText}>{gpsBannerInfo.cta}</Text>
              </AppPress>
              <AppPress style={styles.gpsBannerCloseBtn} onPress={() => setIsBannerDismissed(true)}>
                <Text style={styles.gpsBannerCloseText}>✕</Text>
              </AppPress>
            </View>
          )}
        </View>

        {/* Floating Right Zoom / GPS / Swap / Fit / Reset Controls */}
        <View style={styles.floatingControls}>
          <AppPress
            style={[
              styles.mapCtrlBtn,
              myLocation && styles.mapCtrlBtnActive,
              hasGpsWarning && styles.mapCtrlBtnWarn,
            ]}
            onPress={handleLocateMe}>
            {isLocating ? (
              <ActivityIndicator size="small" color={theme.primary} />
            ) : (
              <Text style={[styles.mapCtrlText, myLocation && styles.mapCtrlTextActive]}>◎</Text>
            )}
            {hasGpsWarning && !isLocating && <View style={styles.mapCtrlWarnDot} />}
          </AppPress>
          <AppPress
            style={styles.mapCtrlBtn}
            onPress={() => inject('window.__MAP_API__ && window.__MAP_API__.zoomIn()')}>
            <Text style={styles.mapCtrlText}>+</Text>
          </AppPress>
          <AppPress
            style={styles.mapCtrlBtn}
            onPress={() => inject('window.__MAP_API__ && window.__MAP_API__.zoomOut()')}>
            <Text style={styles.mapCtrlText}>−</Text>
          </AppPress>
          <AppPress
            style={styles.mapCtrlBtn}
            onPress={() => inject('window.__MAP_API__ && window.__MAP_API__.fitAll()')}>
            <Text style={styles.mapCtrlText}>[ ]</Text>
          </AppPress>
          {(pinA || pinB) && (
            <AppPress style={styles.mapCtrlBtn} onPress={handleSwapPins}>
              <Text style={styles.mapCtrlText}>⇅</Text>
            </AppPress>
          )}
          {(pinA || pinB) && (
            <AppPress style={styles.mapCtrlBtn} onPress={handleReset}>
              <Text style={styles.mapCtrlText}>✕</Text>
            </AppPress>
          )}
        </View>

        {/* Floating Bottom Card (Collapsible, leaves maximum map viewport on small phones) */}
        <View style={[styles.bottomContainer, bottomInsetStyle]} pointerEvents="box-none">
          {!pinA && !pinB ? (
            <View style={styles.hintPill}>
              <Text style={styles.hintText}>
                {myLocation
                  ? `GPS ±${myLocation.accuracy}m · Chạm bản đồ đặt ghim ${activeSlot}`
                  : `Chạm bản đồ đặt ghim ${activeSlot} · Nhấn ◎ lấy vị trí GPS`}
              </Text>
            </View>
          ) : (
            <View style={styles.bottomCard}>
              <View style={styles.sheetHeaderRow}>
                <View style={styles.modeGroup}>
                  {TRAVEL_MODES.map(m => {
                    const active = travelMode === m.key;
                    return (
                      <AppPress
                        key={m.key}
                        style={[styles.modeBtn, active && styles.modeBtnActive]}
                        onPress={() => setTravelMode(m.key)}>
                        <Text style={[styles.modeBtnText, active && styles.modeBtnTextActive]}>
                          {m.label}
                        </Text>
                      </AppPress>
                    );
                  })}
                </View>
                <AppPress style={styles.sheetActionBtn} onPress={handleOpenExternalMaps}>
                  <Text style={styles.sheetActionBtnText}>Mở Maps</Text>
                </AppPress>
                <AppPress
                  style={styles.collapseBtn}
                  onPress={() => setIsSheetExpanded(prev => !prev)}>
                  <Text style={styles.collapseBtnText}>
                    {isSheetExpanded ? 'Thu gọn' : 'Chi tiết'}
                  </Text>
                </AppPress>
              </View>

              {pinA && pinB && (
                <View style={styles.routeStatsRow}>
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>
                      {isRouting ? '...' : route ? formatDistance(route.distanceMeters) : '--'}
                    </Text>
                    <Text style={styles.statLabel}>Thực tế</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>
                      {isRouting ? '...' : route ? formatDuration(route.durationSeconds) : '--'}
                    </Text>
                    <Text style={styles.statLabel}>Thời gian</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statCell}>
                    <Text style={styles.statValue}>{formatDistance(straightMeters)}</Text>
                    <Text style={styles.statLabel}>Chim bay</Text>
                  </View>
                </View>
              )}

              {isSheetExpanded && pinA && (
                <AppPress style={styles.pinRow} onPress={() => handleFocusPin('A', pinA)}>
                  <View style={styles.dotA} />
                  <View style={styles.pinInfo}>
                    <Text style={styles.pinTitle} numberOfLines={1}>
                      A: {pinA.name}
                    </Text>
                    <Text style={styles.pinCoords} numberOfLines={1}>
                      {pinA.lat.toFixed(5)}, {pinA.lng.toFixed(5)} · {pinA.address}
                    </Text>
                  </View>
                  <AppPress style={styles.copyBtn} onPress={() => handleCopyCoords('A', pinA)}>
                    <Text style={styles.copyBtnText}>Copy</Text>
                  </AppPress>
                  <AppPress style={styles.pinClearBtn} onPress={() => handleRemovePin('A')}>
                    <Text style={styles.pinClearBtnText}>✕</Text>
                  </AppPress>
                </AppPress>
              )}

              {isSheetExpanded && pinB && (
                <AppPress style={styles.pinRow} onPress={() => handleFocusPin('B', pinB)}>
                  <View style={styles.dotB} />
                  <View style={styles.pinInfo}>
                    <Text style={styles.pinTitle} numberOfLines={1}>
                      B: {pinB.name}
                    </Text>
                    <Text style={styles.pinCoords} numberOfLines={1}>
                      {pinB.lat.toFixed(5)}, {pinB.lng.toFixed(5)} · {pinB.address}
                    </Text>
                  </View>
                  <AppPress style={styles.copyBtn} onPress={() => handleCopyCoords('B', pinB)}>
                    <Text style={styles.copyBtnText}>Copy</Text>
                  </AppPress>
                  <AppPress style={styles.pinClearBtn} onPress={() => handleRemovePin('B')}>
                    <Text style={styles.pinClearBtnText}>✕</Text>
                  </AppPress>
                </AppPress>
              )}
            </View>
          )}
        </View>
      </View>
    </AppScreen>
  );
};

export default memo(MapScreen);
