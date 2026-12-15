# Production Observability, Crash Reporting & Local Flight Recorder

Hệ thống giám sát lỗi và truy vết hành vi người dùng chuẩn Production cho `react-native-template-best-performance` (`src/libs/observability/`), kết hợp **Local Flight Recorder (MMKV v4 offline)** + **Firebase Crashlytics (miễn phí 100% không giới hạn)** + **Sentry Pluggable Adapter**.

---

## 1. Kiến trúc 3 lớp (Adapter Pattern)

```text
Auto-Instrumentation (Navigation, API Client, AppState, Auth, ErrorBoundary, Global ErrorUtils)
        │
        ▼
  PII Scrubber (Che password, token, authorization, cookie, otp, Bearer ...)
        │
        ├──► Layer 1: Local Flight Recorder (MMKV Ring Buffer - 100 breadcrumbs gần nhất)
        │             └─ Lưu phiên hiện tại + phiên trước (đánh dấu CRASHED nếu văng app)
        │             └─ Xem trực tiếp tại FlightRecorderScreen & Copy Diagnostic JSON
        │
        ├──► Layer 2: Firebase Crashlytics (Free 100%, Native + JS Crash, Custom Keys, Logs)
        │
        └──► Layer 3: Pluggable Sentry Adapter (`createSentryReporter(Sentry)`)
```

### Vì sao thiết kế theo mô hình này?
1. **Không mất dấu vết khi mất mạng**: Local Flight Recorder ghi đồng bộ xuống MMKV (micro-giây). Nếu khách hàng gặp lỗi lúc offline, mở lại app vẫn xem được chính xác 100 bước thao tác ngay trước khi crash.
2. **Miễn phí 100% cho cộng đồng & startup**: Firebase Crashlytics miễn phí hoàn toàn không giới hạn số lượng sự kiện crash, dùng chung cấu hình Firebase sẵn có của repo. Mặc định tắt thu thập ở bản Debug (`!__DEV__` và `crashlytics_debug_enabled: false` trong `firebase.json`) để không làm rác dữ liệu crash trên Firebase Console; chỉ bật tự động trên bản Release (Dev Release / Staging / Production), còn Local Flight Recorder luôn ghi đầy đủ ở mọi môi trường.
3. **Bảo mật dữ liệu nhạy cảm (PII Scrubbing)**: Mọi breadcrumb và context trước khi ghi xuống MMKV hoặc đẩy lên cloud đều đi qua `scrubSensitiveData` / `scrubString` để che `password`, `token`, `authorization`, `Bearer ...`, `otp`, `pin`, và tự chặn circular reference.

---

## 2. Các điểm tự động gắn Log (Auto-Instrumentation)

- **Navigation** (`src/navigation/AppNavigation.tsx`): Tự động ghi breadcrumb `NAV` mỗi khi chuyển màn hình (`Screen -> <RouteName>`).
- **Network API** (`src/api/apiClient.ts`): Ghi breadcrumb `API` gồm `method`, `url`, `status`, `durationMs` (và mã lỗi khi request fail) — không lưu request/response body hay header nhạy cảm.
- **App Lifecycle** (`src/libs/observability/observability.ts`): Ghi `LIFECYCLE` khi app chuyển `active` / `background` / `inactive` hoặc nhận `memoryWarning` từ OS.
- **Auth Context** (`src/store/useAuthStore.ts`): Đồng bộ `userId` khi đăng nhập (`setSession`) và xoá khi đăng xuất (`clearSession`).
- **3 tầng bắt Crash JS**:
  1. React Render Crash: `ErrorBoundary` (`src/components/portals/AppProvider.tsx`)
  2. Uncaught JS Crash ngoài cây React: `ErrorUtils.setGlobalHandler`
  3. `logger.error(...)` non-fatal qua `setErrorReporter`

---

## 3. Cách mở Flight Recorder trên thiết bị

- **Môi trường Dev / Dev Release (`__DEV__ || IS_DEV`)**: Bấm trực tiếp vào thẻ **Flight Recorder** trên `HomeScreen`.
- **Môi trường Production (QA / Support lấy log từ máy khách)**: Bấm **5 lần liên tiếp trong 3 giây** vào dòng **Version** ở cuối `HomeScreen` để mở `FlightRecorderScreen`, chọn tab **Phiên Trước (`CRASHED`)** và bấm **Copy Report (JSON)** gửi cho đội Dev.

---

## 4. Firebase Analytics, Remote Config (Force Update / Maintenance) & Nút Giả Lập Crash

### A. Firebase Analytics (`src/firebase/analyticsService.ts`)
- Tự động kết nối vào `src/utils/analytics.ts` khi khởi động (`AppProvider.tsx`).
- Tự bắn `screen_view` mỗi lần chuyển màn (`AppNavigation.tsx`), `setUserId` / `resetAnalyticsData` khi đăng nhập/đăng xuất (`useAuthStore.ts`), và event khi bật Remote Config Gate hoặc bấm nút test crash.

### B. Firebase Remote Config (`src/firebase/remoteConfigService.ts` + `remote_config.json`)
- Gộp gọn thành **2 JSON parameter** có cờ `enabled: true/false` để bật/tắt an toàn không sợ thiếu key:
  1. `maintenance_config` (`JSON`): `{ "enabled": false, "title": "...", "message": "..." }`
     - Đặt `"enabled": true` → khoá app ngay lập tức.
     - Bảo trì xong đặt `"enabled": false` → app **tự động mở khoá** qua real-time listener `onConfigUpdate` (hoặc người dùng bấm nút **Kiểm tra lại** ngay trên màn bảo trì).
  2. `force_update_config` (`JSON`): `{ "enabled": false, "minVersion": "1.0.0", "title": "...", "message": "...", "storeUrlIos": "...", "storeUrlAndroid": "..." }`
     - Chỉ khoá khi **cả** `"enabled": true` **và** `BUILD_VERSION < minVersion`; tắt `"enabled": false` là mở khoá ngay.
- **Đẩy template `remote_config.json` lên Firebase `tuan-core` bằng 1 lệnh**:
  ```bash
  npx -y firebase-tools@latest login
  npx -y firebase-tools@latest deploy --only remoteconfig --project tuan-core
  ```

### C. Nút Nổi Giả Lập Crash (`CrashTestFloatingButton.tsx`)
- Chỉ hiển thị ở `__DEV__ || IS_DEV` (ẩn hoàn toàn trên Production Release).
- Kéo thả tự do ở cạnh phải màn hình (`CRASH`), hỗ trợ 3 chế độ test ngay lập tức: **Native Crash (Crashlytics)**, **JS Fatal Crash**, và **Non-Fatal Error**, đồng bộ ghi log cả trên Firebase Crashlytics, Firebase Analytics lẫn Local Flight Recorder.

---

## 5. Hướng dẫn kích hoạt thêm Sentry (tuỳ chọn cho team lớn)

Nếu dự án của bạn dùng thêm Sentry để xem Source Maps trỏ thẳng dòng `.tsx` gốc:

1. Cài SDK chính thức và cấu hình `DSN`:
   ```bash
   yarn add @sentry/react-native
   ```
2. Đăng ký adapter tại `AppProvider.tsx` (hoặc `index.js`) trước `observability.init()`:
   ```ts
   import * as Sentry from '@sentry/react-native';
   import { createSentryReporter, observability } from '@/libs/observability';

   Sentry.init({ dsn: 'YOUR_SENTRY_DSN' });
   observability.registerReporter(createSentryReporter(Sentry));
   ```
   Toàn bộ Navigation, API, Lifecycle, Auth và ErrorBoundary sẽ tự động đẩy sang cả Sentry mà không cần sửa thêm bất kỳ màn hình nào.
