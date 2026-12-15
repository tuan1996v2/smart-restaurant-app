---
name: rn-best-performance-dev
description: Use when developing, maintaining, refactoring, or adding features, screens, components, APIs, or modules in the react-native-template-best-performance React Native project.
---

# React Native Best Performance Template Development Guide

Chuẩn hóa kiến trúc, quy tắc lập trình, phong cách thiết kế UI/UX và quy chuẩn kỹ thuật cho dự án **`react-native-template-best-performance`** (React Native 0.88.1, React 19.3 + React Compiler, Expo Modules SDK 58, TypeScript Strict Mode, Zustand 5 + MMKV v4, Reanimated 4.8, FlashList 2).

**REQUIRED BACKGROUND:** Trước khi bắt đầu BẤT KỲ tác vụ nào trong dự án này, bạn **BẮT BUỘC** phải đọc và tuân thủ 2 skill sau:

1. **`using-superpowers`** — Quy tắc tìm và kích hoạt skill phù hợp trước MỌI hành động (kể cả đặt câu hỏi làm rõ). Nếu có skill liên quan, PHẢI dùng, không được bỏ qua.
2. **`karpathy-guidelines`** — Quy tắc lập trình tối giản: Think Before Coding (nêu rõ assumption, hỏi khi chưa rõ), Simplicity First (code tối thiểu, không thêm gì không được yêu cầu), Surgical Changes (chỉ sửa đúng chỗ cần sửa, match existing style), Goal-Driven Execution (định nghĩa success criteria rõ ràng, verify trước khi kết luận).
3. **Sub-skills chuyên biệt trong repo (kích hoạt đúng ngữ cảnh):**
   - **Khởi tạo dự án mới / Setup Firebase (`firebase-bootstrap`)**: Khi user mới clone về dự án mới hoặc yêu cầu tạo/đổi Firebase Project, tải `google-services.json`/`GoogleService-Info.plist`, hoặc deploy Remote Config → **BẮT BUỘC** đọc và làm theo `.agents/skills/firebase-bootstrap/SKILL.md`. Thứ tự chuẩn: **luôn đổi tên App & Bundle ID/Application ID (`yarn init:project`) TRƯỚC, sau đó mới chạy `yarn setup:firebase --non-interactive`** (mặc định lấy Project ID theo `bundleId` dạng `com-company-app`, hoặc dùng ID user chỉ định; tuyệt đối không tự chế hay tự thêm ký tự cuối nếu trùng toàn cầu — nếu trùng thì báo user đổi ID khác); chỉ nhờ user chạy `firebase login` nếu chưa đăng nhập.
   - **Kiểm duyệt App Store / Google Play (`app-store-compliance`)**: Khi user chuẩn bị submit Store hoặc kiểm tra policy → kích hoạt `.agents/skills/app-store-compliance/SKILL.md` hoặc chạy `yarn compliance`.

> **Không tuân thủ 2 skill trên = vi phạm quy trình dự án.**

---

## ⭐️ NGUYÊN TẮC THỰC THI & PHÂN QUYỀN BẮT BUỘC (CRITICAL EXECUTION RULES)

1. **PHẠM VI CÔNG VIỆC (STRICT SCOPE):**

   - Chỉ tập trung vào việc đọc, viết, sửa các file code theo đúng yêu cầu tính năng.
   - Tuyệt đối **KHÔNG** tự ý mở emulator, can thiệp ADB, chạy test UI tự động nếu không được yêu cầu.

2. **PHÂN QUYỀN THỰC THI (PERMISSIONS):**

   - **Thao tác code:** User đã ủy quyền toàn bộ. Tự động tạo, sửa, xóa file code và refactor mà **KHÔNG cần hỏi hay bắt user xác nhận từng bước nhỏ**.
   - **Thao tác ngoài file code:** Cài thêm package mới (`yarn add`), thay đổi native project (`android/`, `ios/`), hoặc chạy script can thiệp hệ thống bắt buộc phải hỏi ý kiến user trước khi thực hiện.

3. **QUY TRÌNH KIỂM TRA (VERIFICATION):**

   - Sau khi hoàn thành code, bước kiểm tra bắt buộc:
     ```bash
     npx eslint <các file vừa sửa hoặc tạo>
     ```
   - Chạy TypeScript kiểm tra lỗi type nếu cần: `npx tsc --noEmit`.
   - Nếu pass 0 lỗi: **DỪNG LẠI NGAY LẬP TỨC** và báo cáo kết quả ngắn gọn (danh sách file đã sửa + tóm tắt logic).

4. **ĐÁNH GIÁ CÔNG VIỆC & NGÂN SÁCH TOOL (TASK TRIAGE & FAST-PATH):**

   - **Task nhỏ (sửa text, đổi màu, thêm 1 param API, fix null, đổi điều kiện if...):**
     - **Ngân sách:** Tối đa **1 - 2 tool calls** (1 tool đọc đúng file + 1 tool sửa file).
     - **Cấm over-engineering:** Không sửa lan man các file xung quanh.
     - **Thời gian thực thi:** Hoàn thành trong **1 - 2 phút**.
   - **Task vừa (thêm 1 component, 1 dialog, 1 hook, 1 hàm API):** Ngân sách tối đa **3 - 5 tool calls**.
   - **Task lớn (toàn bộ màn hình hoặc feature mới):** Lập kế hoạch ngắn gọn rồi thực hiện dứt điểm.

5. **QUY CHUẨN COMMIT & QUY ĐỊNH GIT (STRICT GIT POLICY & COMMIT STANDARDS):**

   - **Nguyên tắc an toàn (Safety Rule):** Tuyệt đối **KHÔNG BAO GIỜ tự ý chạy `git commit` hay `git push`** sau khi sửa code hay thêm tính năng. Thao tác commit và push **CHỈ ĐƯỢC THỰC HIỆN KHI USER YÊU CẦU ĐÍCH DANH** trong lượt chat đó (ví dụ: "commit cho tôi", "push code lên").

   - **Khi user yêu cầu commit, BẮT BUỘC tuân thủ các quy tắc sau:**

     1. **Commit Title (Tiêu đề):**
        - Bắt buộc viết bằng **Tiếng Anh (English)** theo chuẩn Conventional Commits: `<type>(<scope>): <short summary>`.
        - `<type>`: `feat`, `fix`, `refactor`, `style`, `perf`, `chore`, `docs`.
        - `<scope>`: Tên màn hình, component hoặc module (ví dụ: `network`, `chat`, `auth`, `home`, `theme`...).
        - Ngắn gọn, rõ ràng, súc tích, mô tả đúng những gì code thể hiện.
        - Ví dụ:
          - `feat(network): implement mock API simulator screen and requests inspector test suite`
          - `fix(home): resolve question mark icon rendering and prioritize feature cards`
          - `fix(otp): resolve countdown timer synchronization with background state`
     2. **Commit Details (Nội dung chi tiết bên dưới):**

        - Bắt buộc viết bằng **Tiếng Việt có dấu**, dùng danh sách gạch đầu dòng (`- `), cách tiêu đề 1 dòng trống.
        - Mô tả rõ ràng, ngắn gọn, súc tích, phản ánh chính xác thay đổi kỹ thuật và nghiệp vụ thực tế (endpoints, payload, định dạng tham số, model mapping, UI/State, bug fixes). Tuyệt đối không ghi mơ hồ, chung chung.
        - Mẫu chuẩn:

          ```
          <type>(<scope>): <English title summarizing change>

          - <Thay đổi kỹ thuật/nghiệp vụ cụ thể 1>
          - <Thay đổi kỹ thuật/nghiệp vụ cụ thể 2>
          - <Thay đổi kỹ thuật/nghiệp vụ cụ thể 3>
          ```

     3. **Surgical Staging (Chỉ stage file cần thiết):**
        - Chỉ commit các file nghiệp vụ liên quan trực tiếp đến yêu cầu (`git add <file1> <file2>`).
        - Tuyệt đối **KHÔNG** dùng lệnh bừa bãi như `git add .` hoặc `git add -A` khi có các file không liên quan.
        - Tuyệt đối **KHÔNG** tự tiện commit các file cấu hình cục bộ (`.vscode/`, `build.sh`, local scripts, temporary test data trong `scratch/`, hoặc các file đang được staged/modified riêng của dev) trừ khi được yêu cầu đích danh.
     4. **Tích Hợp ESLint / Prettier / Husky Gatekeeper:**
        - Template tích hợp sẵn **Husky + lint-staged** trong pre-commit hook (tự động chạy ESLint & Prettier trên staged files).
        - **Bắt buộc kiểm tra trước khi commit:** Chạy `npx eslint <các file staged>` và đảm bảo 0 error, 0 warning. Nếu còn lỗi lint, Husky hook sẽ chặn commit và gây fail.
        - **CẤM** dùng `--no-verify` để né tránh Husky hook, trừ khi user chỉ định rõ ràng. Mọi code commit lên repo phải là code sạch chuẩn 100%.

---

## 1. Cấu Trúc Dự Án & Vị Trí File Chuẩn

```
src/
├── api/                   # Axios client (apiClient.ts với 401 Refresh Queue), endpoints.ts
├── assets/                # icon/ (SVG icons), images/, fonts/, bootsplash/
├── components/
│   ├── portals/           # AppProvider, OfflineBanner, AppGateOverlay, FpsHUD, GlobalLoading, Alert/Toast
│   └── ui/                # Design System (AppText, AppHeader, EmptyState, AppScreen, AppButton,
│                          # AppPress, AppTextInput, AppImage, superGallery, superBanner, swipeItem, skeleton)
├── env/                   # Multi-env configs (development/production) — chuyển qua scripts/switchEnv.js
├── features/              # Feature-Sliced Super App modules (mẫu: features/auth/{api,screens,index.ts})
├── firebase/              # 🔥 Firebase v27.2 (analyticsService.ts, fcmService.ts, remoteConfigService.ts)
├── hooks/                 # useRenderLog.ts (Debug re-render count — chỉ chạy khi __DEV__)
├── i18n/                  # i18n.tsx (MMKV persisted), locales/vi.json, locales/en.json
├── navigation/            # AppNavigation.tsx (Static API v8), types.ts, linking.ts, NavigationService.ts
├── screens/               # Các màn hình showcase tùy chọn (gỡ được qua yarn modules:prune); camera & qrScan dùng expo-camera + expo-image-picker + AppVideoPlayer
├── storage/               # mmkv.ts (publicStorage vs AES-encrypted secureStorage)
├── store/                 # Zustand 5 stores (useAuthStore, useFeatureFlagStore, useThemeStore, useLoadingStore, useNavigationStore)
├── theme/                 # Colors.ts, Tokens.ts (Spacing, Radius, Typography, Shadows), Responsive.ts, useStyles.ts
└── utils/                 # analytics.ts, logger.ts, formatters.ts, validators.ts
```

---

## 2. Triết Lý Tối Ưu Hiệu Năng, Máy Yếu / RAM Thấp & 120 FPS

Template được thiết kế để duy trì **60 - 120 FPS mượt mà trên cả thiết bị Android cấu hình yếu, RAM thấp (2–4GB RAM)**:

1. **Không Re-render trên JS Thread cho Animation, Countdown & Swipe:**
   - Dùng `Reanimated 4` (`useSharedValue`, `useAnimatedStyle`, `useAnimatedScrollHandler` với `'worklet';`).
   - **CẤM** gọi `withRepeat` / `withSpring` / `withTiming` **bên trong `useAnimatedStyle`** (sẽ khởi tạo lại animation mỗi tick/render). Luôn kích hoạt trong `useEffect` / `useAnimatedReaction` / event handler và **BẮT BUỘC `cancelAnimation(...)` trong cleanup khi unmount**.
   - **CẤM** animate thuộc tính layout (`top: '%'`, `height`, `margin`) trong vòng lặp vô hạn — chỉ animate GPU properties (`transform`, `opacity`).
   - Mọi `Gesture.Pan()` / `Gesture.Tap()` từ `react-native-gesture-handler` **BẮT BUỘC bọc `useMemo`** để tránh hủy/đăng ký lại native handler mỗi render.
   - Đếm ngược (timer/countdown): Dùng `AnimatedTextInput` cập nhật text trên UI thread hoặc `Countdown` / `RecordingTimer`, tuyệt đối không dùng `setInterval` + `useState`.
2. **Tiết Kiệm RAM & Bitmap trên Máy Cấu Hình Yếu:**
   - **CẤM** dùng `Image` từ `react-native` cho ảnh mạng — luôn dùng `AppImage` (hoặc `Image` từ `expo-image`) với `cachePolicy="memory-disk"`, `recyclingKey`, và `decodeFormat="rgb"` (giảm ~50% RAM bitmap trên Android cho ảnh không cần kênh alpha).
   - Trong `FlashList` / feed cuộn nhanh: dùng `<AppImage showSkeleton={false} animationDuration={0} decodeFormat="rgb" />` (hoặc truyền `thumbnailSource`) để tự động chạy **Fast-path (1 `<ExpoImage>` duy nhất, 0 `<View>` wrapper, 0 `useState`, 0 `useThemeStore`)**.
   - Trên `AppPress` bên trong list item: **BẮT BUỘC bật `disableAnimation`** để chạy Fast-path (0 `SharedValue`, 0 `onLayout`, 0 `Animated.View`).
3. **Truyền Điều Khiển Qua Ref (Imperative Handle Pattern):**
   - Các modal, gallery, bottom sheet nặng (như `SuperGallery`): Dùng `useImperativeHandle` + `forwardRef`. Parent component mở qua `ref.current.open()` mà **không làm re-render parent**.
4. **FlashList v2 Chuẩn 60–120 FPS:**
   - Dùng `@shopify/flash-list` v2 thay thế FlatList (v2 tự đo chiều cao qua Fabric — **không** thêm `estimatedItemSize`).
   - Nếu list có nhiều layout khác nhau (ví dụ bài 0/1/2/3/4+ ảnh): **BẮT BUỘC khai báo `getItemType`** để tách recycle pool.
   - Đặt `drawDistance={600}` (cho fling nhanh) và `scrollEventThrottle={8}` (bắt nhịp 120Hz trên iOS ProMotion; `CADisableMinimumFrameDurationOnPhone=true` đã bật sẵn trong `Info.plist`).
   - Tránh `setState` trong thân render khi cell recycle — dùng derived override state hoặc `useRecyclingState`.
   - Luôn bọc item card bằng `React.memo` và truyền `styles`/`theme` từ card xuống các atom con (giảm số Zustand subscriptions/card).
5. **Zustand Atomic Selectors & `useStyles` Module Cache:**
   - **CẤM** `const { a, b } = useSomeStore()` (subscribe toàn bộ store) — luôn viết `useSomeStore(state => state.a)`.
   - `useStyles(createStyles)` đã tự cache kết quả `StyleSheet.create(...)` theo cặp `(factory, mode)` bằng `WeakMap` ở cấp module — toàn app chỉ khởi tạo stylesheet đúng 1 lần/mode.
6. **Kiểm Tra Re-render Thừa Khi Phát Triển:**
   - Đặt `useRenderLog('TênComponent')` ở đầu **screen** khi debug (tuyệt đối **KHÔNG** để `useRenderLog` trong UI component dùng chung thuộc `src/components/ui/`).

---

## 2.5. Danh Mục Core Component Dùng Chung (Core UI Kit Catalog)

> **NGUYÊN TẮC TÁI SỬ DỤNG:** Trước khi viết bất kỳ UI nào mới, **BẮT BUỘC** tra bảng dưới đây và tái sử dụng đúng component chuẩn của dự án — không tự viết lại button, input, image, modal, toast, skeleton, hay swipe item.

| Component | Đường dẫn Import | Khi nào dùng & Lưu ý hiệu năng (Props chính) |
|---|---|---|
| **`AppScreen`** | `@/components/ui/appScreen/AppScreen` | Khung gốc mọi màn hình (tự xử lý SafeArea + StatusBar theo Dark/Light). Props: `edges`, `backgroundColor`, `statusBarStyle`, `testID`. |
| **`AppHeader`** | `@/components/ui/appHeader/AppHeader` | Header chuẩn có nút Back, `title`, `subtitle`, `rightComponent`, `safeTop`. |
| **`AppText`** | `@/components/ui/appText/AppText` | Typography chuẩn theo Design Tokens (`variant`, `color`, `weight`, tự chặn `maxFontSizeMultiplier={1.3}`). Dùng thay cho `<Text>` thô. |
| **`AppButton`** | `@/components/ui/appButton/AppButton` | Nút bấm 3D chính có spring physics (`size="sm" | "md" | "lg"`, `haptic`, `title`, `loading`, `disabled`, `debounceTime`, `disableAnimation`, `testID`). Dùng `size="sm"` cho nút phụ trong card/hàng ngang. |
| **`AppPress`** | `@/components/ui/appPress/AppPress` | Vùng chạm có debounce & ripple. **Trong `FlashList` / list dài PHẢI truyền `disableAnimation`** để bật Fast-path (0 `SharedValue`). Forward đủ `PressableProps` (`hitSlop`, `onLongPress`, `testID`). |
| **`AppImage`** | `@/components/ui/appImage/AppImage` | Ảnh mạng chuẩn dựa trên `expo-image` (`cachePolicy="memory-disk"`, `recyclingKey`). Tự bật **Fast-path** khi có `thumbnailSource` hoặc `showSkeleton={false}`. Trong list truyền `showSkeleton={false}`, `animationDuration={0}`, `decodeFormat="rgb"`. |
| **`AppProgressBar`** | `@/components/ui/appProgress/AppProgressBar` | Thanh tiến độ + chữ `%` / `MB` chạy 100% UI Thread (GPU `scaleX` + `AnimatedTextInput`). Truyền `progress: SharedValue<number>` để stream download / WebView **0 React re-renders**. |
| **`AppVideoPlayer`** | `@/components/ui/appVideo/AppVideoPlayer` | Trình phát video chuẩn production (`react-native-video` v7 Nitro Modules, `forwardRef` play/pause/seekTo/retry/enterFullscreen/enterPictureInPicture). Hỗ trợ Loading/Error+Retry UI, `paused`, `rate`, `muted`, `volume`, `ignoreSilentSwitchMode`, tự pause khi `blur`/`background`, `keepScreenAwake` (`expo-keep-awake`), `pictureInPicture`, `fullscreenAutorotate`. |
| **`AppTextInput`** | `@/components/ui/appTextInput/AppTextInput` | Input form chuẩn (`forwardRef`, `label`, `required`, `error`, `secureTextEntry`, `onClear`, `leftIcon`, `rightIcon`). Label đã memo độc lập. |
| **`AppInputSearch`** | `@/components/ui/appTextInput/AppInputSearch` | Thanh tìm kiếm có icon search + nút xóa nhanh, hỗ trợ đầy đủ Dark Mode (`forwardRef`, `onChangeText`, `onPressSearch`, `right`, `width`). |
| **`AppSkeleton`** | `@/components/ui/skeleton/AppSkeleton` | Shimmer loading hỗ trợ Dark/Light Mode, tự hủy animation khi unmount. Props: `width`, `height`, `style`. |
| **`EmptyState`** | `@/components/ui/emptyState/EmptyState` | Trạng thái rỗng / lỗi / bảo trì có icon, `title`, `description`, CTA button. |
| **`SuperBanner`** | `@/components/ui/superBanner/SuperBanner` | Carousel banner parallax dùng `expo-image` + `useWindowDimensions`. Props: `data`, `height`, `loop`, `autoplay`, `autoplayInterval`, `onPressItem`, `style`. |
| **`SuperGallery`** | `@/components/ui/superGallery/SuperGallery` | Trình xem ảnh full-screen pinch-to-zoom (`useImperativeHandle`, `expo-image`, safe-area). Gọi `galleryRef.current?.open(images, index)` — 0 re-render parent. |
| **`SwipeableItemWrapper`** | `@/components/ui/swipeItem` | Item vuốt trái/phải/full-swipe tối ưu cho `FlashList` (đo kích thước bằng `SharedValue`, 0 re-render, tự reset khi recycle `id`). |
| **`OTPInput`** | `@/components/ui/OTP` | Input OTP hỗ trợ SMS Autofill & Paste (`maxLength`, `onComplete`, `render`, `ref`). |
| **`Countdown`** | `@/components/ui/countdown/Countdown` | Đếm ngược 100% UI thread (`initialSeconds`, `onFinished`, `prefix`, `suffix`), tự đồng bộ khi quay lại từ background. |
| **`RecordingTimer`** | `@/components/ui/recordingTimer/RecordingTimer` | Đồng hồ đếm thời gian quay video 100% UI thread (`elapsedTime: SharedValue<number>`). |
| **`CameraViewfinder`** | `@/components/ui/cameraViewfinder/CameraViewfinder` | Khung quét QR/Barcode dùng `expo-camera`, scan line chạy GPU `translateY` (`isScanning`, `flashEnabled`, `height`, `onBarcodeScanned`). |
| **`BlurContainer` / `IconButton`** | `@/components/ui/blurContainer/BlurContainer`, `@/components/ui/iconButton/IconButton` | Kính mờ iOS + fallback bán trong suốt nhẹ GPU trên Android. `IconButton` nhận cả `PressableProps` và `tint`/`intensity`. |
| **`Toast` & `CustomAlert`** | `@/components/ui/alert/useAlertStore`, `@/components/ui/toast/ChatToastManager` | `toast.success/error/warning()` & `chatToastManager.onNewMessage()` dùng chung **1 `ToastContainer`** duy nhất ở root (Dark/Light Mode, chống deadlock). `useAlertStore.getState().showAlert(...)` hỗ trợ `icon`, exit animation & Android Back. |
| **`AppBottomSheet`** | `@/components/ui/bottomSheet/AppBottomSheet` | Bottom Sheet 120 FPS (Gesture Handler + Reanimated 4): hỗ trợ đa `snapPoints`, chạm nền mờ đóng, kéo xuống đóng, Android Back và `GestureHandlerRootView` bên trong `Modal`. |
| **`AppSwitch`** | `@/components/ui/appSwitch/AppSwitch` | Switch Reanimated 4 (`size="sm" \| "md" \| "lg"`, `haptic`, `label`, `description`, Dark/Light). Dùng thay cho `<Switch>` thô của RN. |
| **`AppCheckbox`** | `@/components/ui/appCheckbox/AppCheckbox` | Checkbox Reanimated 4 với spring check pop (`size="sm" \| "md" \| "lg"`, `haptic`, `label`, `description`). |
| **`AppTag`** | `@/components/ui/appTag/AppTag` | Tag/Chip đa biến thể (`variant="soft" \| "solid" \| "outline"`, `tone`, `size`, `selected`, `onPress`, `onRemove`). |
| **`AppAvatar`** | `@/components/ui/appAvatar/AppAvatar` | Avatar dùng `expo-image` (`memory-disk`) tự fallback chữ cái đầu có màu ổn định + `status="online" \| "offline" \| "busy"` + `size="xs".."xl"`. |
| **`useDevOverlayStore`** | `@/store/useDevOverlayStore` | Store Zustand + MMKV ẩn/hiện 4 nút nổi (`fpsHud`, `themeSwitch`, `crashButton`, `networkButton`) toàn cục hoặc theo từng màn hình (`setScreenOverlaysHidden`). |
| **`GlobalLoading`** | `@/store/useLoadingStore` | `GlobalLoading.show(msg)` / `GlobalLoading.hide()` — ref-counted, atomic selector. |

---

## 3. Hệ Thống Styling & Responsive Scaling Bắt Buộc

### A. Responsive Scaling (`src/theme/Responsive.ts`)

_Chuẩn gốc thiết kế theo iPhone 14 (`390 x 844`). Tuyệt đối không hardcode kích thước dạng số cứng (`width: 200, padding: 16`)._

| Hàm                 | Mục đích                          | Ví dụ sử dụng                                                    |
| ------------------- | --------------------------------- | ---------------------------------------------------------------- |
| `s(size)`           | Scale theo chiều ngang (Width)    | `width: s(24)`, `borderRadius: s(12)`, `marginHorizontal: s(16)` |
| `vs(size)`          | Scale theo chiều dọc (Height)     | `height: vs(48)`, `marginTop: vs(12)`, `paddingVertical: vs(16)` |
| `ms(size, factor?)` | Moderate scale (co giãn vừa phải) | `padding: ms(16)`, `margin: ms(8)`                               |
| `fs(size)`          | Font size scale                   | `fontSize: fs(16)`                                               |

### B. Hook `useStyles` & `AppTheme` Tokens

**Quy tắc bất di bất dịch:** Tuyệt đối **KHÔNG DÙNG INLINE STYLES** (`style={{ padding: 10 }}` vi phạm ESLint `react-native/no-inline-styles`).
Tất cả styles phải nằm trong file riêng `*.styles.ts` và được wrap qua `useStyles`:

```tsx
// FeatureScreen.styles.ts
import { StyleSheet } from 'react-native';
import { s, vs, ms, fs } from '@/theme/Responsive';
import { AppTheme } from '@/theme/Colors';

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.background,
      paddingHorizontal: s(16),
    },
    title: {
      fontSize: fs(18),
      fontWeight: '700',
      color: theme.text,
      marginBottom: vs(8),
    },
    card: {
      backgroundColor: theme.card,
      borderRadius: s(12),
      padding: ms(16),
      borderWidth: 1,
      borderColor: theme.border,
    },
  });

export default createStyles;
```

Trong component:

```tsx
import { useStyles } from '@/theme/useStyles';
import createStyles from './FeatureScreen.styles';

const FeatureScreen = () => {
  const styles = useStyles(createStyles);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Title</Text>
    </View>
  );
};
```

---

## 4. Hệ Thống Icon SVG & Tránh Lỗi Font Dấu Hỏi Chấm `?`

1. **Bộ Icon SVG:**
   - Toàn bộ icons được định nghĩa bằng `react-native-svg` trong `src/assets/icon/`.
   - Mỗi icon nhận `props: SvgProps` và dùng `props.fill` cho `stroke` hoặc `fill`.
   - Bắt buộc export qua `src/assets/icon/index.ts`.
2. **Quy tắc tránh lỗi hiển thị dấu hỏi chấm `?` trên Android:**
   - **CẤM** đặt ký tự Emoji Unicode (như `💬`, `📡`, `🔑`, `📋`) bên trong các chuỗi text hiển thị trên UI (`<Text>...</Text>`, `title`, `subtitle`).
   - Nhiều dòng máy Android hoặc font tùy biến không có glyphs cho emoji và sẽ biến chữ thành `?` hoặc ô vuông rỗng.
   - Luôn sử dụng icon SVG chuyên biệt thay vì emoji trong văn bản.

---

## 5. Hệ Thống Điều Hướng (Navigation v8 Static API)

Template sử dụng React Navigation Static API:

1. **Đăng ký màn hình mới:** Mở `src/navigation/AppNavigation.tsx`, thêm màn hình vào `MainStack`:
   ```tsx
   MyNewScreen: {
     screen: MyNewScreen,
     options: { title: 'Tên màn hình', headerShown: false },
   },
   ```
2. **Điều hướng toàn cục Type-safe qua `NavigationService` (gọi ở bất kỳ đâu):**

   ```tsx
   import NavigationService from '@/navigation/NavigationService';

   NavigationService.navigate('MyNewScreen', { id: '123' });
   NavigationService.push('MyNewScreen');
   NavigationService.replace('HomeScreen');
   NavigationService.back();
   ```

---

## 6. Quản Lý State Toàn Cục (Zustand 5.x)

1. **Global Loading:**
   ```tsx
   import { GlobalLoading } from '@/store/useLoadingStore';
   GlobalLoading.show('Đang xử lý dữ liệu...');
   GlobalLoading.hide();
   ```
2. **Toast & Alert Tức Thì:**

   ```tsx
   import { toast, useAlertStore } from '@/components/ui/alert/useAlertStore';

   // Toast (gọi được ở cả ngoài component / trong axios interceptor)
   toast.success('Thao tác thành công!');
   toast.error('Có lỗi xảy ra!');
   toast.warning('Cảnh báo kết nối');

   // Modal Alert
   const showAlert = useAlertStore.getState().showAlert;
   showAlert({
     title: 'Xác nhận xóa',
     content: 'Bạn có chắc chắn muốn xóa?',
     buttons: [
       { text: 'Hủy', style: 'cancel' },
       { text: 'Xóa ngay', onPress: () => handleDelete() },
     ],
   });
   ```

3. **Theme Store:**
   ```tsx
   import { useThemeStore } from '@/store/useThemeStore';
   const mode = useThemeStore(state => state.mode); // 'light' | 'dark'
   const setMode = useThemeStore(state => state.setMode);
   ```

---

## 7. Đa Ngôn Ngữ (i18n)

1. Khi thêm bất kỳ nhãn text hiển thị mới, **BẮT BUỘC** khai báo cả 2 file:
   - `src/i18n/locales/vi.json` (Tiếng Việt)
   - `src/i18n/locales/en.json` (Tiếng Anh)
2. Cách dùng trong Component:
   ```tsx
   import { useTranslation } from 'react-i18next';
   const { t } = useTranslation();
   <Text>{t('common.confirm')}</Text>;
   ```

---

## 8. Network Layer, Dev Tools & Quy Ước `__DEV__ || IS_DEV`

1. Gọi API bằng `apiClient` từ `src/api/apiClient.ts` (đã gắn sẵn token và requests-inspector).
2. Khi cần test hoặc debug API, mở `NetworkSimulatorScreen` hoặc bật modal của `react-native-requests-inspector`:
   ```tsx
   import { useNetworkStore } from '@/libs/requests-inspector';
   useNetworkStore.getState().setModalVisible(true);
   ```
3. **Phân biệt cờ Dev Tools và Console Log:**
   - **UI / Dev Tools & Telemetry** (`RequestsInspector`, `FpsHUD`, `HomeScreen` card của `FlightRecorderScreen`, `perfMonitor` startup/navigation telemetry, `ButtonSwitchTheme`, `ReactotronConfig`, `ErrorBoundary` dev logs): bật theo điều kiện `__DEV__ || IS_DEV` (import `IS_DEV` từ `@/env`) để hoạt động cả trên bản **Dev Release** (`yarn android-build-APK:dev`) và ẩn khỏi màn chính trên Production Release.
   - **Production Observability (`src/libs/observability/`)**: Hệ thống bắt crash & ghi Flight Recorder 100 breadcrumbs (MMKV + Firebase Crashlytics + Sentry adapter) luôn chạy an toàn ở mọi môi trường (đã có `piiScrubber` che dữ liệu nhạy cảm); trên Production có thể mở `FlightRecorderScreen` bằng thao tác bấm 5 lần vào Version footer ở `HomeScreen`.
   - **Console Log** (`logger` tại `src/utils/logger.ts`, `useRenderLog` tại `src/hooks/useRenderLog.ts`): **chỉ** bật khi `__DEV__`, tuyệt đối không ăn theo `IS_DEV`.
4. **Camera, Picker, File, Biometric, Haptics, WebView & Localization (Expo SDK 58):**
   - Camera & QR dùng **`expo-camera`** (`CameraView`, không dùng `react-native-vision-camera`).
   - Chọn ảnh từ thư viện dùng **`expo-image-picker`** (`launchImageLibraryAsync` — Photo Picker chuẩn Google Play, không cần `react-native-image-picker`).
   - Ngôn ngữ hệ thống dùng **`expo-localization`** (`getLocales()`, thay thế `react-native-localize`).
   - Copy clipboard dùng **`expo-clipboard`** (`setStringAsync`, tích hợp sẵn trong `clipboardHelper.ts`).
   - Tải file % zero re-render dùng **`expo-file-system`** (`DownloadTask`) + **`AppProgressBar`** (`SharedValue`), KHÔNG cập nhật `useState` trong `onProgress`.
   - Rung phản hồi dùng **`hapticFeedback`** (`@/utils/haptics`, bọc `expo-haptics`); Sinh trắc học dùng **`expo-local-authentication`** kết hợp `secureStorage` MMKV AES.
   - Mở URL nội bộ (Privacy Policy / Điều khoản / Docs) dùng **`WebViewScreen`** (`react-native-webview`) thay vì văng ra trình duyệt ngoài.

---

## 9. Quy Trình Chuẩn Để Tạo Tính Năng Mới (Step-by-step Feature Recipe)

Khi người dùng yêu cầu thêm 1 màn hình hoặc 1 tính năng mới, hãy thực hiện theo đúng các bước:

```
Bước 1: Phân tích & Thu thập Reuse Map
  ├── Tìm xem có component nào tái sử dụng được (AppButton, AppTextInput, SuperBanner...)
  └── Xác định các Icon SVG và màu theme cần dùng

Bước 2: Tạo Screen & Styles
  ├── Tạo `src/screens/<featureName>/<FeatureName>Screen.styles.ts` (dùng s, vs, ms, fs, AppTheme)
  └── Tạo `src/screens/<featureName>/<FeatureName>Screen.tsx` (dùng useStyles, React.memo, useCallback)

Bước 3: Khai báo i18n
  ├── Thêm key vào `src/i18n/locales/vi.json`
  └── Thêm key vào `src/i18n/locales/en.json`

Bước 4: Đăng ký Điều Hướng
  └── Khai báo trong `MainStack` tại `src/navigation/AppNavigation.tsx`

Bước 5: Kiểm Tra Lỗi & Tối Ưu
  ├── Chạy `npx eslint <các file vừa tạo>`
  ├── Đảm bảo 0 warning, 0 error, không có inline styles, không có emoji gây lỗi font.
  └── Trước khi build release / submit Store: chạy `yarn compliance` (hoặc gọi skill `app-store-compliance`).
```

---

## 10. Bảng Red Flags - Dấu Hiệu Vi Phạm Cần Dừng Lại Ngay

| Hành động                                                                                                  | Thực tế                                                   | Cách sửa đúng                                                                                 |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Viết inline styles `style={{ padding: 12 }}`                                                               | Vi phạm ESLint flat config                                | Chuyển vào file `*.styles.ts` dùng `createStyles`                                             |
| Hardcode pixel cứng `width: 300, height: 50`                                                               | Vỡ giao diện trên màn hình nhỏ/lớn                        | Dùng `s(300), vs(50)` từ `@/theme/Responsive`                                                 |
| Đặt emoji unicode vào `<Text>` (`title="💬 Tin nhắn"`)                                                     | Bị lỗi hiển thị dấu hỏi chấm `?` trên Android             | Bỏ emoji khỏi string, dùng SVG component (`IconComment`)                                      |
| Dùng `useState` cho hoạt ảnh hoặc countdown nhanh                                                          | Giảm FPS, nghẽn JS Thread, tốn pin                        | Dùng Reanimated SharedValue (`useSharedValue`)                                                |
| Gọi `withRepeat`/`withSpring` trong `useAnimatedStyle` hoặc quên `cancelAnimation` khi unmount             | Churn/leak animation vô hạn trên UI thread                | Kích hoạt trong `useEffect`/`useAnimatedReaction`/event và luôn `cancelAnimation` ở cleanup   |
| Dùng `Image` từ `react-native` cho ảnh mạng hoặc quên `disableAnimation` trên `AppPress` trong `FlashList` | Spike RAM trên máy yếu, tạo 40+ SharedValues/card         | Dùng `AppImage` (`showSkeleton={false}`, `decodeFormat="rgb"`) và `AppPress disableAnimation` |
| Tạo `Gesture.Pan()`/`Tap()` không bọc `useMemo` hoặc subscribe cả Zustand store                            | Gỡ/gắn lại native gesture & re-render thừa mỗi lần render | Luôn bọc `useMemo` cho RNGH gesture; luôn dùng atomic selector `useStore(s => s.field)`       |
| Dùng `FlashList` v2 với nhiều layout mà thiếu `getItemType`                                                | Unmount/mount lại subtree liên tục khi cuộn nhanh         | Khai báo `getItemType` tách recycle pool (không thêm `estimatedItemSize` ở v2)                |
| Tự ý chạy `git commit` hoặc `git push`                                                                     | Vi phạm quy định bảo mật git                              | Dừng lại, báo cáo file đã sửa để user tự quyết định                                           |
| Đọc transcript cũ hoặc grep lan man                                                                        | Đốt quota, kéo dài thời gian                              | Đi thẳng vào file đích với số lượng tool calls tối thiểu                                      |
