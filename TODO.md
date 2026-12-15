# TODO — Roadmap Tối Ưu, Nợ Kỹ Thuật & Rủi Ro

> **Nhánh hiện tại:** `upgrade/rn-0.88.1-expo-sdk-58` (React Native `0.88.1` + React `19.3.0` + Expo Modules SDK 58 + Reanimated `4.8.0` + Nitro Modules `0.37.2`).
>
> File này ghi nhận toàn bộ **rủi ro sau nâng cấp**, **nợ kỹ thuật tồn đọng**, và **lộ trình tối ưu P0 → P1 → P2** để triển khai cuốn chiếu từng bước sau khi merge nhánh nâng cấp.

---

## ⚠️ 1. Rủi ro cần theo dõi sau khi nâng lên RN `0.88.1` + Expo SDK 58

- [ ] **React Navigation v8 Alpha (`8.0.0-alpha.51` / `native-stack@alpha.59`) & `react-native-video@7.0.0-rc.0`:**
  - *Rủi ro:* Đang ở kênh pre-release (`alpha` / `rc`), API có thể đổi nhẹ trước khi lên stable.
  - *Hành động:* Theo dõi release notes và chốt lên bản `stable` ngay khi React Navigation v8 & RN Video v7 phát hành chính thức.
- [ ] **iOS `SceneDelegate.swift` + Firebase + BootSplash:**
  - *Rủi ro:* RN `0.88.1` chuyển khởi tạo `UIWindow` sang `SceneDelegate.swift` (yêu cầu của iOS 27 / `UIScene` lifecycle). Cần test thực tế cold launch (BootSplash fade), Deep Link / Universal Link (`RCTLinkingManager.scene`), và Push Notification mở app từ trạng thái killed/background.
- [ ] **Android AGP 9 + Gradle 9.4.1 (`compileSdk 37`) + `edgeToEdgeEnabled=true`:**
  - *Rủi ro:* Đang bật 2 cờ opt-out tạm thời trong `android/gradle.properties` (`android.builtInKotlin=false`, `android.newDsl=false` — sẽ bị gỡ ở AGP 10). Đồng thời `edgeToEdgeEnabled=true` có thể làm lệch padding status bar / bottom bar ở một số màn hình chưa bọc `AppScreen`.
  - *Hành động:* Rà soát giao diện các màn hình trên Android 15/16+ (đặc biệt `CameraScreen`, `QrScanScreen`, `DetailScreen`, `StoryScreen`).
- [ ] **`react-native-gesture-handler` v3 (`3.5.1`) & `react-native-reanimated-carousel` v5 (`5.2.2`):**
  - *Rủi ro:* Nâng major version từ v2 → v3 và v4 → v5. Cần test lại thao tác vuốt (`SwipeableScreen`, `SuperBanner`, `SuperGallery`, kéo thả `FpsHUD` & bóng nổi `RequestsInspector`).
- [ ] **`@react-native-firebase/*` v27 (`27.2.0`) & `expo-notifications`:**
  - *Rủi ro:* RNFB v27 chuyển sang **SwiftPM (`firebase-ios-sdk`)** nên `ios/Podfile` đã đổi sang `use_frameworks! :linkage => :dynamic` và nâng iOS deployment target lên `16.4` (yêu cầu của Expo SDK 58). Đã chuyển local foreground notification từ `@notifee/react-native` sang `expo-notifications@58`.
  - *Hành động:* Build thực tế Xcode target `template` để xác nhận dynamic linkage tương thích hoàn toàn với `react-native-worklets@0.14.1`, và test notification channel Android + tap action trên thiết bị thật.
- [ ] **Android Gradle 9.4.1 offline cache & `react-native-nitro-image`:**
  - *Lưu ý:* `react-native-nitro-image@0.15.2` được giữ lại vì `react-native-vision-camera@5.2.5` phụ thuộc native vào `NitroImage` podspec (sẽ gắn kèm vào module `camera` khi làm CLI `yarn modules:prune`).
  - *Lưu ý môi trường:* Máy dev đang có `~/.gradle/init.d/offline.gradle` nên cần tạm tắt offline mode cho lần sync Gradle 9.4.1 đầu tiên để tải `foojay-resolver-convention:1.0.0` & AGP 9 artifacts.

---

## ✅ 2. Nợ kỹ thuật & Bug lõi (Phase P0 — Đã hoàn thành)

### A. TypeScript, Lint & Testing Quality Gate
- [x] Fix sạch toàn bộ lỗi `npx tsc --noEmit` (strict TypeScript API mặc định trên RN 0.88 — 0 errors trên toàn bộ repo):
  - `src/navigation/AppNavigation.tsx` & `src/navigation/NavigationService.ts` (khai báo param types chuẩn + `initialRouteName: 'HomeScreen'`, `useMemo` cho `navTheme`).
  - `src/components/ui/appTextInput/AppTextInput.tsx` (`StyleSheet.create`), `AppInputSearch.tsx` (import `IconSearch`/`IconClose`, fix `onPressSearch` & `DimensionValue`).
  - `src/components/ui/iconButton/IconButton.tsx` (fix đường dẫn `../blurContainer/BlurContainer`).
  - `src/components/ui/recordingTimer/RecordingTimer.tsx`, `ChatToastContainer.tsx`, `ChatMessage.tsx`, `Message.tsx`, `OTP/*`, `SuperBanner.tsx` (Carousel v5), `SuperGallery.tsx` (GestureViewer v3), thay `StyleSheet.absoluteFillObject` → `StyleSheet.absoluteFill`.
  - Các màn hình `DetailScreen`, `StoryScreen`, `CameraScreen`, `PhotoScreen`, `VideoScreen`, `ChatDemoScreen`, `ChatRoomScreen`, `ChatSimulatorScreen`, `ComponentGalleryScreen`, `NetworkSimulatorScreen`, `QrScanScreen`, `SwipeableScreen`, `HomeScreen`.
- [x] Cấu hình `jest.setup.js` & `jest.config.js` mock các native modules + bổ sung unit test (`useLoadingStore.test.ts`, `Responsive.test.ts`).
- [x] Bổ sung `yarn typecheck`, `yarn lint:check`, và `yarn test --ci` vào `.github/workflows/ci.yml`.
- [ ] *(Tùy chọn)* Bật rule `simple-import-sort` trong `eslint.config.mjs` (để sau để tránh diff format lan rộng sang hàng trăm file cũ).

### B. Bug hiệu năng & kiến trúc lõi
- [x] **`FpsHUD.tsx` chạy `useFrameCallback` ngay cả ở Production:** Di chuyển guard `__DEV__` lên `AppProvider.tsx` (`{__DEV__ ? <FpsHUD /> : null}`), bỏ `<GestureHandlerRootView>` lồng thừa, thay `Clipboard` deprecated bằng `copyToClipboard`.
- [x] **Trùng `<KeyboardProvider>`:** Xóa `<KeyboardProvider>` thừa ở `App.tsx`.
- [x] **`AppProvider.tsx`:** Xóa `LogBox.ignoreAllLogs(true)`, bỏ `StatusBar.setTranslucent/setBackgroundColor` deprecated; chỉ mount `<ButtonSwitchTheme />` ở `__DEV__`; cleanup `setupFCM()` khi unmount.
- [x] **`Responsive.ts` double-scale font:** Bỏ `* PixelRatio.getFontScale()` trong `fs()` (kèm unit test kiểm chứng).
- [x] **`useStyles.ts` gọi `StyleSheet.create` 2 lần:** Bỏ bọc `StyleSheet.create` thừa ở `useStyles.ts`.
- [x] **`AppTextInput.tsx` stale closure:** Gỡ `arePropsEqual` bỏ qua `onChangeText` / `label` / `placeholder`.
- [x] **`Countdown.tsx`:** Không đọc `timeString.value` trong lúc render (`defaultValue`), bỏ `'worklet'` / `runOnJS` thừa trong `setInterval`.
- [x] **`useLoadingStore.ts`:** Chuyển từ boolean `isLoading` sang ref-counter `loadingCount` (kèm unit test kiểm chứng).
- [x] **`fcmService.ts`:** Đưa background message handler lên top-level `index.js` (`registerFCMBackgroundHandler()`), lazy-init `getMessaging()`, trả về hàm `unsubscribe` cleanup.
- [x] **`scripts/genScreen.js`:** Chèn route mới vào **cuối** `MainStack` và bỏ prop `isPaddingBottom` không tồn tại trên `AppScreen`.

### C. Vệ sinh Repo & Bảo mật
- [x] Xóa các file rác: `package-lock.json`, `lint_output.txt`, `.intlayer/`, `src/components/ui/OTP/demo.gif`.
- [x] Dọn tên/URL dự án cũ trong `package.json` (`Template-$DATE.apk`, `ios/template.xcworkspace`) và `src/env/scripts/environments/` (`api-dev.example.com` / `api.example.com`, sửa `production.txt` chuẩn `ENV = 'production'` + `;`).
- [x] Tạo mẫu `.example` cho `google-services.json` & `GoogleService-Info.plist`, thêm file thật vào `.gitignore` và gỡ khỏi git tracking.
- [x] Gỡ bỏ toàn bộ ký tự emoji khỏi `src/i18n/locales/vi.json` & `en.json`, bổ sung key `common.back`.
- [x] Di chuyển `TmpMultiInput.tsx` + `validate.ts` về `src/screens/register/RegisterScreen.tsx`.

---

## ✅ 3. Phase P1 — Tối Ưu Hiệu Năng Tối Đa (Đã hoàn thành)

- [x] **Kích hoạt MMKV v4 Nitro (`src/storage/mmkv.ts`):** Dùng `createMMKV()` + Zustand `StateStorage` persist đồng bộ cho `useThemeStore`, ngôn ngữ `i18n` (`changeAppLanguage`), và `useAuthStore`.
- [x] **React Compiler (React 19) + Strip `console.log`:** Bật `babel-plugin-react-compiler@1.0.0` trong `babel.config.js`, thêm `babel-plugin-transform-remove-console` cho production, tạo `src/utils/logger.ts`.
- [x] **Tối ưu Android/iOS Release Build:**
  - Bật `enableProguardInReleaseBuilds = true` & `shrinkResources true` trong `android/app/build.gradle`, bổ sung ProGuard/R8 rules (`proguard-rules.pro`) và cấu hình release signing qua `gradle.properties`/env.
  - Mở lại đầy đủ ABIs (`armeabi-v7a,arm64-v8a,x86,x86_64`) trong `android/gradle.properties`.
  - Thêm `android:maxSdkVersion="32"` cho `READ_EXTERNAL_STORAGE` / `WRITE_EXTERNAL_STORAGE` trong `AndroidManifest.xml`.
- [x] **Responsive động:** Thêm hook `useResponsive()` lắng nghe `useWindowDimensions()` trong `src/theme/Responsive.ts`.

---

## ✅ 4. Phase P2 — Chuẩn Hóa Production Starter Template & Modular CLI (Đã hoàn thành)

- [x] **Network & Utilities Layer:**
  - Hoàn thiện `src/api/apiClient.ts`: gắn `baseURL` từ env, đính `Authorization: Bearer`, xử lý **401 Refresh Token Queue**, chuẩn hóa `ApiError`, chỉ gắn `RequestsInspector` ở `__DEV__`.
  - Viết hoàn chỉnh `src/api/endpoints.ts`, `src/utils/formatters.ts`, `src/utils/validators.ts` kèm unit tests (`apiClient.test.ts`, `storageAndAuth.test.ts`, `utils.test.ts`). *(Giữ gọn nhẹ thuần Axios + Zustand + MMKV, không cài TanStack Query.)*
- [x] **Navigation & Deep Linking:**
  - Tách `src/navigation/types.ts` (phá bỏ hoàn toàn vòng phụ thuộc 3 chiều `AppNavigation ↔ NavigationService ↔ useNavigationStore`).
  - Bổ sung `src/navigation/linking.ts` (Deep Link / Universal Link), `useMemo` cho `navTheme`, `NavigationService.reset`.
- [x] **Multi-env Cross-Platform:**
  - Thêm Android `productFlavors` (`dev` với suffix `.dev` & `usesCleartextTraffic=true`, `staging`, `prod`), iOS `ios/Config/{Dev,Staging,Prod}.xcconfig`, và script đa HĐH `scripts/switchEnv.js` thay thế `build.sh` trong `package.json`.
- [x] **Hệ thống Gắn/Gỡ Module tùy chọn (`yarn modules:list` / `yarn modules:prune`):**
  - Tạo `scripts/modules.manifest.json` + `scripts/pruneModules.js` hỗ trợ `--list`, `--remove=...`, `--core-only`, `--dry-run`.
- [x] **Template Bootstrap:** Thêm `template.config.js` và CLI `scripts/initProject.js` (`yarn init:project`) đổi tên App, Bundle ID, Application ID, Deep Link Scheme tự động.

---

## ✅ 5. Phase P3 — Super App Readiness Polish (Đã hoàn thành)

- [x] **Vệ sinh triệt để & Decouple `HomeScreen.tsx` cho `yarn modules:prune`:** Xóa 4 file chết (`build.sh`, `src/env/scripts/enviroment.js`, `src/navigation/NavDebugger.tsx`, `src/firebase/firebase.json`), tách `IconCamera` / `IconArrowLeft` về `src/assets/icon/`, thêm marker `@module` (cả line & JSX comment) cho `HomeScreen.tsx`, cập nhật badge `0.88+` & `Vision v5`.
- [x] **Bảo mật Storage 2 tầng (`src/storage/mmkv.ts`):** Tách `publicStorage` (cache/preferences) và `secureStorage` (AES-encrypted cho Auth Token + hook `configureSecureStorageKey`), chuyển `useAuthStore` sang `secureMmkvStorage`.
- [x] **Design System Core (Zero-Dependency):** Bổ sung `src/theme/Tokens.ts` (`Spacing`, `Radius`, `Typography`, `Shadows`), `AppText`, `AppHeader`, và `EmptyState`.
- [x] **Observability, Feature Flags & App Gate Overlays:** Tạo `src/utils/analytics.ts` (gắn tự động vào `AppNavigation.onStateChange`), nối `ErrorBoundary.onError` → `logger.error`, tạo `useFeatureFlagStore` (`useFeatureFlag`, `isOffline`, `isMaintenanceMode`, `isForceUpdateRequired`), `OfflineBanner`, và `AppGateOverlay`.
- [x] **Feature-Sliced Reference Module (`src/features/auth/`):** Xây dựng module mẫu hoàn chỉnh (`api/authApi.ts`, `screens/LoginScreen.tsx`, `index.ts`), gắn route `LoginScreen` + deep link `login`, kèm unit test `__tests__/superAppCore.test.ts`.
