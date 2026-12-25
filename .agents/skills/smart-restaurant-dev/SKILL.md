---
name: smart-restaurant-dev
description: Use when developing, maintaining, refactoring, or adding features, screens, components, APIs, or modules in the Smart Restaurant App (React Native 0.88.1, iPad Landscape-first & Mobile, 120 FPS).
---

# Smart Restaurant App — Best Performance & iPad-First Development Guide

Chuẩn hóa kiến trúc, quy tắc lập trình, hiệu năng tối đa và phong cách thiết kế **iPad Landscape-first + iOS Glass UI** cho dự án **Smart Restaurant App** (React Native 0.88.1, React 19.3 + React Compiler, Expo Modules SDK 58, TypeScript Strict Mode, Zustand 5 + MMKV v4, Reanimated 4.8, FlashList 2).

**REQUIRED BACKGROUND:**

1. **`karpathy-guidelines` (Mặc định cho MỌI tác vụ):** Bắt buộc tuân thủ trong mọi task — Think Before Coding (nêu rõ assumption, hỏi khi chưa rõ), Simplicity First (code tối thiểu, không thêm gì không được yêu cầu), Surgical Changes (chỉ sửa đúng chỗ cần sửa, match existing style), Goal-Driven Execution (định nghĩa success criteria rõ ràng, verify trước khi kết luận).
2. **`using-superpowers` (Chỉ dùng cho tác vụ lớn):** Chỉ kích hoạt khi bắt đầu xây dựng một tính năng lớn nhiều luồng nghiệp vụ hoặc kiến trúc mới cần chia nhỏ từng bước để kiểm soát.

> **Không tuân thủ `karpathy-guidelines` = vi phạm quy trình dự án.**

---

## ⭐️ NGUYÊN TẮC THỰC THI & PHÂN QUYỀN BẮT BUỘC

1. **PHẠM VI CÔNG VIỆC (STRICT SCOPE):**
   - Chỉ tập trung vào việc đọc, viết, sửa các file code theo đúng yêu cầu tính năng.
   - Tuyệt đối **KHÔNG** tự ý mở emulator, can thiệp ADB, chạy test UI tự động nếu không được yêu cầu.
2. **PHÂN QUYỀN THỰC THI:**
   - **Thao tác code:** Tự động tạo, sửa, xóa file code theo đúng yêu cầu.
   - **Tạo UI component dùng chung mới:** Hạn chế tối đa việc tạo component mới — **BẮT BUỘC** tái sử dụng Core UI Kit ở Mục 2.5; **nếu thực sự cần tạo component UI mới phải hỏi ý kiến người dùng trước**.
   - **Thao tác ngoài file code:** Cài thêm package mới (`yarn add`), thay đổi native project (`android/`, `ios/`) bắt buộc phải hỏi ý kiến người dùng trước.
3. **QUY TRÌNH KIỂM TRA (VERIFICATION):**
   ```bash
   yarn lint:fix && yarn verify
   ```
   (`tsc --noEmit && eslint . --ext .js,.jsx,.ts,.tsx --max-warnings 0 && jest --watchAll=false`) — phải đạt 0 lỗi TS, 0 cảnh báo ESLint, toàn bộ test pass.
4. **QUY ĐỊNH GIT:**
   - Tuyệt đối **KHÔNG tự ý chạy `git commit` hay `git push`** trừ khi user yêu cầu đích danh.
   - Khi commit: tiêu đề **Tiếng Anh** (`<type>(<scope>): <short summary>`), nội dung chi tiết bên dưới **Tiếng Việt có dấu** dạng gạch đầu dòng `- `, stage đúng các file liên quan (không `git add .`), **cấm** dùng `--no-verify`.

---

## 1. Cấu Trúc Dự Án Smart Restaurant App

```text
src/
├── api/                 # apiClient.ts (JWT + X-Device-Token + 401 handler), endpoints.ts, types.ts
├── assets/icon/         # SvgStrokeIcon + vector icons chuẩn 24x24
├── components/
│   ├── portals/         # AppProvider, RealtimeBridge, FpsHUD, OfflineBanner, GlobalLoading, Toast, Alert
│   └── ui/              # Core UI Kit (xem Mục 2.5)
├── env/                 # Multi-env configs (development/staging/production)
├── features/
│   ├── auth/            # Login, Register (OTP), Profile (staffCode), ChangePassword, Biometric
│   ├── guest/           # Home kiosk, DeviceBind (X-Device-Token), TableSelection, TableDetail,
│   │                    # Menu, Cart, OrderDetail (cancel PENDING item/order, VietQR)
│   ├── kitchen/         # KitchenScreen (Batches, FIFO Queue, Orders)
│   ├── cashier/         # CashierScreen (Pending, History, Checkout + VietQR live preview)
│   ├── admin/           # MenuManagement, RevenueReport (Daily Chart + Top 10), Staff, Floors, DeviceLogs
│   ├── inventory/       # InventoryScreen (All, Low-stock alerts, Adjust In/Out, CRUD)
│   └── realtime/        # sseClient (XMLHttpRequest SSE), realtimeBus, RealtimeBridge, useRealtimeReload
├── hooks/               # useRenderLog.ts (__DEV__ only)
├── i18n/                # vi.json, en.json (bắt buộc khai báo đủ cả 2 ngôn ngữ)
├── navigation/          # AppNavigation.tsx (Static API v8), NavigationService.ts, types.ts
├── storage/             # mmkv.ts (publicStorage vs AES secureStorage)
├── store/               # useAuthStore, useThemeStore, useLoadingStore, useNavigationStore, useDevOverlayStore
└── theme/               # Colors.ts, Tokens.ts, Responsive.ts (s, vs, ms, fs), useStyles.ts
```

---

## 2. Triết Lý Tối Ưu Hiệu Năng, Máy Yếu / RAM Thấp & 120 FPS

1. **Không Re-render trên JS Thread cho Animation, Countdown & Swipe:**
   - Dùng `Reanimated 4` (`useSharedValue`, `useAnimatedStyle`, `useAnimatedScrollHandler` với `'worklet';`).
   - **CẤM** gọi `withRepeat` / `withSpring` / `withTiming` **bên trong `useAnimatedStyle`**. Luôn kích hoạt trong `useEffect` / `useAnimatedReaction` / event handler và **BẮT BUỘC `cancelAnimation(...)` trong cleanup khi unmount**.
   - **CẤM** animate thuộc tính layout (`top: '%'`, `height`, `margin`) trong vòng lặp vô hạn — chỉ animate GPU properties (`transform`, `opacity`).
   - Mọi `Gesture.Pan()` / `Gesture.Tap()` từ `react-native-gesture-handler` **BẮT BUỘC bọc `useMemo`**.
   - Đếm ngược: dùng `AnimatedTextInput` / `Countdown` trên UI thread, tuyệt đối không dùng `setInterval` + `useState`.
2. **Tiết Kiệm RAM & Bitmap trên Máy Cấu Hình Yếu:**
   - **CẤM** dùng `Image` từ `react-native` cho ảnh mạng — luôn dùng `AppImage` (`expo-image` với `cachePolicy="memory-disk"`, `recyclingKey`, `decodeFormat="rgb"`).
   - Trong `FlashList`: dùng `<AppImage showSkeleton={false} animationDuration={0} decodeFormat="rgb" />` (Fast-path: 1 `<ExpoImage>`, 0 wrapper, 0 `useState`).
   - Trên `AppPress` bên trong list item: **BẮT BUỘC bật `disableAnimation`** (0 `SharedValue`, 0 `onLayout`).
3. **Truyền Điều Khiển Qua Ref (Imperative Handle Pattern):**
   - Các modal, gallery, bottom sheet nặng: dùng `useImperativeHandle` + `forwardRef`, mở qua `ref.current.open()` để **không làm re-render parent**.
4. **FlashList v2 Chuẩn 60–120 FPS:**
   - Dùng `@shopify/flash-list` v2 (không thêm `estimatedItemSize`).
   - Khai báo `getItemType` khi list có nhiều layout khác nhau, đặt `drawDistance={600}`, `scrollEventThrottle={8}`.
   - Luôn bọc item card bằng `React.memo` và truyền `styles` từ parent xuống.
5. **Zustand Atomic Selectors & `useStyles` Module Cache:**
   - **CẤM** `const { a, b } = useSomeStore()` — luôn viết `useSomeStore(state => state.a)`.
   - `useStyles(createStyles)` đã tự cache theo `(factory, mode)` bằng `WeakMap`.
6. **Real-time SSE (`useRealtimeReload`):**
   - Dùng `useRealtimeReload(events, callback)` để chỉ silent-reload khi màn hình đang focus.

---

## 2.5. Danh Mục Core Component Dùng Chung (Core UI Kit Catalog)

> **NGUYÊN TẮC TÁI SỬ DỤNG:** Trước khi viết bất kỳ UI nào mới, **BẮT BUỘC** tái sử dụng đúng component sẵn có dưới đây. Hạn chế tối đa tạo component mới; nếu phải tạo component UI dùng chung mới, phải hỏi ý kiến người dùng trước.

| Component | Đường dẫn Import | Khi nào dùng & Lưu ý hiệu năng |
|---|---|---|
| **`AppScreen`** | `@/components/ui/appScreen/AppScreen` | Khung gốc mọi màn hình (SafeArea + StatusBar theo Dark/Light). |
| **`AppHeader`** | `@/components/ui/appHeader/AppHeader` | Header glass chuẩn (`title`, `subtitle`, `badge`, `rightComponent`, `safeTop`). Không xếp 2 thanh header chồng nhau. |
| **`AppIcon`** | `@/components/ui/appIcon/AppIcon` | Icon vector thống nhất (`back`, `chevron-left`, `chevron-right`, `search`, `close`, `plus`, `lock`, `settings`, `tablet`, `transfer`, `receipt`, `alert`, `theme`). |
| **`AppText`** | `@/components/ui/appText/AppText` | Typography chuẩn theo Design Tokens (`variant`, `color`, `weight`). Dùng thay cho `<Text>` thô. |
| **`AppButton`** | `@/components/ui/appButton/AppButton` | Nút bấm 3D chính (`size="sm" \| "md" \| "lg"`, `haptic`, `title`, `loading`, `disabled`). |
| **`AppPress`** | `@/components/ui/appPress/AppPress` | Vùng chạm có debounce & ripple. **Trong `FlashList` PHẢI truyền `disableAnimation`**. |
| **`AppImage`** | `@/components/ui/appImage/AppImage` | Ảnh mạng chuẩn (`expo-image`). Trong list truyền `showSkeleton={false}`, `animationDuration={0}`, `decodeFormat="rgb"`. |
| **`AppTextInput`** | `@/components/ui/appTextInput/AppTextInput` | Input form chuẩn (`label`, `required`, `error`, `secureTextEntry`). |
| **`AppInputSearch`** | `@/components/ui/appTextInput/AppInputSearch` | Thanh tìm kiếm glass có icon search + nút xóa nhanh. |
| **`AppBottomSheet`** | `@/components/ui/bottomSheet/AppBottomSheet` | Bottom Sheet 120 FPS (Gesture Handler + Reanimated 4). |
| **`AppSwitch`** / **`AppCheckbox`** | `@/components/ui/appSwitch/AppSwitch`, `appCheckbox` | Switch / Checkbox Reanimated 4 (`size="sm" \| "md" \| "lg"`). |
| **`AppTag`** / **`AppAvatar`** | `@/components/ui/appTag/AppTag`, `appAvatar` | Tag/Chip (`soft \| solid \| outline`) và Avatar (`memory-disk`). |
| **`EmptyState`** / **`AppSkeleton`** | `@/components/ui/emptyState/EmptyState`, `skeleton` | Trạng thái rỗng/lỗi và shimmer loading. |
| **`Toast` & `CustomAlert`** | `@/components/ui/alert/useAlertStore` | `toast.success/error/warning()` & `useAlertStore.getState().showAlert(...)`. |
| **`GlobalLoading`** | `@/store/useLoadingStore` | `GlobalLoading.show(msg)` / `GlobalLoading.hide()`. |

---

## 3. Quy Chuẩn UI/UX iPad Landscape-First & Styling

1. **iPad Chủ Yếu Nằm Ngang (`isTabletLandscape`) — Full Màn Hình, Dễ Nhìn, Dễ Bấm:**
   - Tối ưu layout 2 cột (`flexDirection: 'row'`, `flex: 1`) tận dụng toàn bộ màn hình iPad ngang, không để khoảng trắng thừa.
   - iPad đặt tại bàn, nhân viên đứng nhìn từ xa và khách có cả người lớn tuổi: dùng chữ to rõ (`h1`/`h2`, mã bàn/mã NV `fs(26)`–`fs(88)`), nút bấm cao tối thiểu `ms(50)`–`ms(64)`, ô nhập vừa kích thước dữ liệu thực tế (3–6 ký tự).
   - Giao diện **iOS Glass hiện đại** với `LinearGradient` kính mờ, viền mảnh và khoảng lề tối giản (`ScreenLayout` trong `src/theme/Tokens.ts`).
2. **Không Inline Styles & Responsive Scaling:**
   - Tuyệt đối **KHÔNG DÙNG INLINE STYLES** (`style={{ ... }}`). Mọi styles đặt trong `*.styles.ts` dùng `useStyles`, `s()`, `vs()`, `ms()`, `fs()`. Với biểu đồ động dùng `react-native-svg` (`<Svg>` / `<Rect>`).
3. **Icon SVG & Cấm Emoji:**
   - Mọi icon nét trong `src/assets/icon/` phải dùng `SvgStrokeIcon` (khóa `fill="none"`).
   - **Cấm** đặt emoji Unicode hoặc ký tự text thô (`›`, `‹`) vào JSX.
4. **Đa Ngôn Ngữ (i18n):**
   - Mọi text hiển thị mới bắt buộc khai báo đủ cả `src/i18n/locales/vi.json` và `src/i18n/locales/en.json`.

---

## 4. Bài Học Kinh Nghiệm & Checklist Chống Lặp Lỗi (Anti-Regression Rules)

Tổng hợp các lỗi thực tế đã gặp trong quá trình phát triển để **TUYỆT ĐỐI KHÔNG TÁI DIỄN**:

1. **Phân trang, `useFocusEffect` & Re-render Thừa (Cấm dependency state thay đổi):**
   - **Lỗi từng gặp:** Đưa `items.length` vào dependency của `useFocusEffect` làm app gọi lại `loadData(0)` mỗi lần Load More (xóa ngược data trang sau); không bỏ qua `useEffect` lần mount đầu khiến API bắn 2 lần; `onEndReached` thiếu ref guard làm append trùng item gây giật `FlashList`.
   - **Bắt buộc:** Dùng `hasLoadedRef = useRef(false)` trong `useFocusEffect`; dùng `isFirstFilterEffectRef` bỏ qua lần mount đầu ở `useEffect` filter; dùng `isFetchingMoreRef` + dedupe theo `id` ở `nextPage > 0`; luôn gắn `maintainVisibleContentPosition={{ disabled: true }}` trên `FlashList`.
2. **Lỗi SVG Icon Bị Tô Đen Đặc (`fill="none" {...props}`):**
   - **Lỗi từng gặp:** Spread `{...props}` sau `fill="none"` khiến `fill={theme.text}` hoặc `fill={undefined}` ghi đè thành màu đen đặc (tam giác đen nút Back, chấm tròn đen nút Search), hoặc dùng ký tự text `›`/`‹`.
   - **Bắt buộc:** Mọi stroke icon phải bọc `SvgStrokeIcon` khóa `fill="none"` trên cả `<Svg>` lẫn `<Path>`/`<Circle>`/`<Rect>`, và mọi UI dùng thống nhất `<AppIcon />`.
3. **Trùng Header / Thông Tin Dư Thừa / Sai Ngữ Cảnh Nghiệp Vụ:**
   - **Lỗi từng gặp:** Xếp chồng `<BoundTableBanner compact />` ngay dưới `AppHeader` tạo 2 thanh bar; hiện badge dư thừa (như vừa "Đang có khách" vừa "Gọi tính tiền"); cho khách bàn cố định xem toàn bộ bàn hoặc quên kiểm tra rule nghiệp vụ thực tế BE-FE (vd: có 1 món đang nấu thì không được hủy cả đơn).
   - **Bắt buộc:** Chỉ **1 thanh `AppHeader` duy nhất** (dùng `badge` nếu cần mã bàn). Trước khi làm luồng mới, rà lại đúng nghiệp vụ thực tế theo vai trò (Khách dùng `X-Device-Token` vs Nhân viên dùng JWT) và đồng bộ ràng buộc giữa Mobile & Backend.
4. **Layout iPad Ngang/Dọc & Khả Năng Dễ Bấm Cho Người Lớn Tuổi:**
   - **Lỗi từng gặp:** Kéo form 1 cột lên iPad ngang gây khoảng trắng khổng lồ; làm ô nhập mã 3–6 ký tự dài hết chiều ngang; nút/chữ to trên iPad ngang nhưng tràn khung khi xoay dọc iPad (`200002` + `Sao chép`).
   - **Bắt buộc:** iPad ngang phải phủ 2 cột cân đối không khoảng trống thừa; ô nhập vừa kích thước thực tế; chữ và vùng bấm lớn rõ nhìn từ xa; mọi text/row cạnh badge/button phải có `minWidth: 0`, `flexShrink: 1`, `flexWrap: 'wrap'` hoặc `adjustsFontSizeToFit` để không tràn ở iPad đứng và iPhone.
5. **Cập Nhật Skill Không Được Cắt Bỏ Nguyên Tắc Cốt Lõi:**
   - Khi tinh chỉnh skill chỉ được bổ sung/điều chỉnh đúng phạm vi yêu cầu, **cấm** xóa nhầm quy chuẩn hiệu năng (120 FPS, tiết kiệm RAM, Imperative Handle), danh mục Core UI Kit hay quy tắc sử dụng `karpathy-guidelines` / `using-superpowers`.
6. **Chống Race Condition, Memory Leak SSE & Bão API (`useFocusEffect` / Async):**
   - Mọi tìm kiếm/filter có ô nhập (`MenuScreen`, `TableSelectionScreen`, `MenuManagementScreen`) phải tách `filtersRef` khỏi `useFocusEffect` để không bypass debounce `250ms` và luôn có `requestGenRef` / `qrRequestSeqRef` hủy response cũ ghi đè (kèm reset `isFetchingMoreRef` khi `nextPage === 0`).
   - **Không bỏ `useFocusEffect` ở màn Guest hoặc màn không có SSE** (`HomeScreen`, `TableDetailScreen`, `OrderDetailScreen`, `FloorManagementScreen`, `DeviceLogsScreen`, `InventoryScreen`) — thay vào đó dùng equality bailout (`prev => isSame... ? prev : next`) từ `@/features/guest/utils/snapshotEquality` để đạt `0` re-render khi dữ liệu không đổi.
   - `sseClient` phải giữ cơ chế xoay XHR ở `256 KB`, watchdog `60s`, ngắt khi `AppState === 'background'`, và `useRealtimeReload` debounce `250ms`. `RequestsInspector` luôn bỏ qua `Accept: text/event-stream`.
   - `apiClient`: luôn đặt `originalRequest._retry = true` **trước** khi đẩy vào `failedQueue` (`401` refresh) và guard `wasBound` trước khi reset về `DeviceBindScreen`.
7. **Ổn Định `AppBottomSheet`, Wrapper Input & Xoay Màn Hình (`useStyles`):**
   - **BẮT BUỘC hoist `snapPoints` của `AppBottomSheet` ra hằng số module** (cấm truyền literal `snapPoints={[...]}` inline khiến `Gesture.Pan()` bị dựng lại mỗi lần gõ phím).
   - Component bọc `TextInput` (`AppTextInput`, `AppInputSearch`) phải đặt `{...rest}` **trước** `style={[styles.input, ..., style]}` để caller không ghi đè mất style gốc.
   - `Responsive.ts`: `isTablet` phải guard `height >= 560` khi dùng `width >= 720` để không nhận nhầm điện thoại xoay ngang; `useStyles` invalidate theo `${width}x${height}` (chỉ giữ 1 entry mới nhất mỗi mode).
   - `AppSwitch` / Reanimated: tuyệt đối không gọi `withTiming`/`withSpring` trong `useAnimatedStyle` và không lồng 2 `<Pressable accessibilityRole="switch">`.
8. **Tài Liệu Tham Chiếu Nhanh (Tiết Kiệm Token Khi Phát Triển Tính Năng Mới):**
   - **Kiến trúc & luồng Realtime tương tác (Archify):** `docs/architecture/smart-restaurant-architecture.html`, `docs/architecture/order-realtime-sequence.html`.
   - **Báo cáo Audit mới nhất (Compliance / i18n / Dead Code / SVG Icons):** `docs/audits/2026-12-25-quality-compliance-audit.md`.
   - **Helper dùng chung bắt buộc tái sử dụng:** `@/features/guest/utils/snapshotEquality` (`FLASHLIST_STABLE_CONFIG`, `mergeUniqueById`, `isSame*Snapshot`), `@/features/kitchen/utils/kitchenSorting`.
   - **Baseline test hiện tại:** `yarn verify` (`15/15 test suites · 61/61 tests`). Khi thêm logic/API mới, bổ sung test vào `__tests__/`.
   - **Cảnh báo tồn đọng trước khi release Store:** xem `ios/template/PrivacyInfo.xcprivacy` (`NSPrivacyCollectedDataTypes` đang trống), gỡ quyền thừa trong `Info.plist` & `AndroidManifest.xml`, và tránh dùng 14 icon cũ chưa bọc `SvgStrokeIcon` trong `src/assets/icon/`.
