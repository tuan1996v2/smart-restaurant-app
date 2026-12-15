---
name: firebase-bootstrap
description: Tự động hóa 100% việc khởi tạo Firebase Project mới, đăng ký 6 Android/iOS apps (dev, staging, production), tải google-services.json và GoogleService-Info.plist về đúng thư mục, đồng bộ source code & deploy Remote Config cho người dùng mới clone template. Dùng khi user yêu cầu setup Firebase, tạo Firebase mới, đổi Firebase project, hoặc khởi tạo dự án mới từ template.
---

# Zero-Touch Firebase Bootstrap Skill

Mục tiêu: Người dùng mới **chỉ cần làm đúng 1 việc duy nhất là `firebase login`**. Toàn bộ phần còn lại (tạo Firebase Project, tạo app Android/iOS cho cả 3 môi trường `dev`/`staging`/`production`, tải file config đặt đúng vị trí, cập nhật code/URL store/test, và deploy `remote_config.json`) do AI Agent thực hiện tự động 100% qua CLI.

> **TUYỆT ĐỐI KHÔNG** hướng dẫn người dùng mở Firebase Console để tự bấm tạo project, tự tạo app hay tự tải `google-services.json` / `GoogleService-Info.plist`.

---

## 1. Bản Đồ Các Dịch Vụ Firebase Đang Dùng Trong Template

Template đang tích hợp sẵn **5 packages `@react-native-firebase/*` (v27.2.0)**:

| Dịch vụ Firebase | Package | Files cấu hình & mã nguồn liên quan |
|---|---|---|
| **Core App** | `@react-native-firebase/app` | `android/app/build.gradle` (`com.google.gms.google-services`), `ios/template/AppDelegate.swift` (`FirebaseApp.configure()`), `android/app/google-services.json`, `ios/GoogleService-Info.plist` |
| **FCM (Push Notification)** | `@react-native-firebase/messaging` | `src/firebase/fcmService.ts`, `firebase.json` (`messaging_*`), `ios/template/AppDelegate.swift` (APNs token), `ios/template/template.entitlements` (`aps-environment`) |
| **Remote Config (App Gate)** | `@react-native-firebase/remote-config` | `src/firebase/remoteConfigService.ts`, `remote_config.json`, `firebase.json` (`remoteconfig.template`), `__tests__/remoteConfig.test.ts` |
| **Crashlytics** | `@react-native-firebase/crashlytics` | `src/libs/observability/reporters/crashlyticsReporter.ts`, `android/build.gradle` (`firebase-crashlytics-gradle`), `android/app/build.gradle`, `firebase.json` (`crashlytics_*`), Xcode build phase `[RNFB] Crashlytics Configuration` |
| **Analytics** | `@react-native-firebase/analytics` | `src/firebase/analyticsService.ts`, `src/utils/analytics.ts` |

Cơ chế đa môi trường (`dev` / `staging` / `production`):
- **Android (`android/app/build.gradle`)**: 3 product flavors `dev` (`.dev`), `staging` (`.staging`), `prod` (không suffix).
- **iOS (`ios/Config/{Dev,Staging,Prod}.xcconfig`)**: `PRODUCT_BUNDLE_IDENTIFIER` tương ứng `.dev`, `.staging`, và gốc.
- **Kho lưu config theo môi trường**: `src/env/config/{development,staging,production}/{google-services.json,GoogleService-Info.plist}` (đã gitignore).
- **Đồng bộ khi chạy/build**: `scripts/switchEnv.js` tự động copy config từ `src/env/config/<env>/` ra `android/app/google-services.json` và `ios/GoogleService-Info.plist`.

---

## 2. Quy Trình Thực Thi Tự Động (Agent Workflow)

### Bước 1: Kiểm tra phiên đăng nhập Firebase CLI
Chạy lệnh kiểm tra (ưu tiên `firebase`, fallback `npx -y firebase-tools@latest`):
```bash
firebase login:list --json || npx -y firebase-tools@latest login:list --json
```
- Nếu `result` rỗng (`[]`) hoặc báo chưa đăng nhập:
  - **DỪNG LẠI** và nhờ người dùng chạy đúng 1 lệnh:
    ```bash
    firebase login
    ```
    *(Hoặc `firebase login --no-localhost` nếu chạy qua SSH / terminal không mở được trình duyệt).*
  - Sau khi người dùng xác nhận đã login xong, tiếp tục Bước 2.

### Bước 2: Xác định thông tin ứng dụng mới
Kiểm tra nhanh từ user prompt hoặc file hiện tại (`app.json`, `android/app/build.gradle`):
- `displayName`: Tên app hiển thị (vd: `MySuperApp`).
- `bundleId`: Bundle ID / Application ID (vd: `com.company.mysuperapp`).
- `scheme`: Deep link URL scheme (vd: `mysuperapp`).
- `projectId`: Firebase Project ID (6–30 ký tự, lowercase, `[a-z0-9-]`). Nếu user không chỉ định, script sẽ tự sinh từ `displayName` và tự thêm hậu tố ngẫu nhiên nếu trùng toàn cầu.
- *(Tuỳ chọn)* `devProjectId`: Chỉ dùng nếu user muốn tách riêng Firebase Project cho `dev`/`staging` và `production`. Mặc định dùng chung 1 project với 6 apps riêng (`.dev`, `.staging`, gốc) là gọn và ổn định nhất.
- *(Tuỳ chọn)* `appStoreId`: Apple App Store ID nếu app đã có trên App Store Connect.

Nếu user chưa cung cấp `displayName` và `bundleId` (mà repo vẫn đang giữ `com.tuanos.tuancore`), hãy hỏi ngắn gọn 1 lần duy nhất trước khi chạy.

### Bước 3: Khởi tạo tên dự án & chạy `yarn setup:firebase`
1. Nếu cần đổi tên app, `bundleId` và `scheme` deep link (hoặc chưa chạy `init:project`):
   ```bash
   yarn init:project --name="<displayName>" --bundleId="<bundleId>" --scheme="<scheme>"
   ```
2. Chạy script tự động khởi tạo toàn bộ Firebase ở chế độ non-interactive:
   ```bash
   yarn setup:firebase --non-interactive --name="<displayName>" --bundleId="<bundleId>" --projectId="<projectId>"
   ```
   *(Thêm `--useExisting` nếu user muốn gắn vào một Firebase Project đã tạo sẵn; thêm `--devProjectId="<id>"` nếu tách 2 project; thêm `--appStoreId="<id>"` nếu có).*

Script `scripts/setupFirebase.js` sẽ tự động làm toàn bộ:
1. Tạo Firebase Project mới (hoặc dùng project sẵn có) và ghi `.firebaserc`.
2. Tạo đủ **6 Firebase Apps** (3 Android + 3 iOS cho `.dev`, `.staging`, và bản gốc) — có idempotent check nên chạy lại nhiều lần không lỗi trùng.
3. Tải đủ 6 file `google-services.json` & `GoogleService-Info.plist` vào `src/env/config/{development,staging,production}/`.
4. Cập nhật `storeUrlAndroid` (và `storeUrlIos` nếu có `--appStoreId`) trong `remote_config.json`, `src/firebase/remoteConfigService.ts`, `__tests__/remoteConfig.test.ts`, và fallback `SettingsScreen.tsx`.
5. Chạy `node scripts/switchEnv.js dev` để đồng bộ ngay config `development` ra `android/app/google-services.json` và `ios/GoogleService-Info.plist`.
6. Deploy `remote_config.json` lên Firebase (`firebase deploy --only remoteconfig`).
7. Kiểm tra chéo tất cả 6 file config khớp đúng `project_id` và `package_name` / `BUNDLE_ID`.

### Bước 4: Xác minh cuối cùng (Verification)
Sau khi `yarn setup:firebase` thành công, chạy kiểm tra:
```bash
yarn verify
```
Nếu có thể kiểm tra Remote Config trên cloud:
```bash
firebase remoteconfig:versions:list --project <resolvedProjectId>
```

Báo cáo lại ngắn gọn cho người dùng:
- Project ID đã tạo / liên kết và link Firebase Console.
- Danh sách 6 file config đã tải và đồng bộ cho `development`, `staging`, `production`.
- Trạng thái deploy `remote_config.json` và kết quả `yarn verify`.
- **1 lưu ý duy nhất ngoài phạm vi Firebase CLI**: Nếu sau này build iOS trên thiết bị thật / App Store có dùng Push Notification (FCM), cần upload **APNs Auth Key (`.p8`)** từ Apple Developer Portal vào *Firebase Console -> Project Settings -> Cloud Messaging* (vì bước này cần Apple Developer Account). Còn Android FCM, Remote Config, Crashlytics và Analytics đã hoạt động sẵn sàng 100%.

---

## 3. Xử Lý Sự Cố Thường Gặp (Troubleshooting)

- **Tài khoản Google mới chưa chấp nhận Firebase/GCP Terms of Service**: Nếu `projects:create` báo lỗi ToS, hướng dẫn user truy cập `https://console.firebase.google.com/` 1 lần duy nhất để đồng ý điều khoản, hoặc tạo sẵn 1 project trống rồi chạy lại với `--useExisting --projectId=<id>`.
- **`npx -y firebase-tools@latest` lỗi 403 / mạng**: Dùng `firebase` local (`npm install -g firebase-tools`), `setupFirebase.js` tự ưu tiên `firebase` trong PATH trước khi fallback sang `npx`.
- **Lỗi Gradle `No matching client found for package name 'com.xxx.staging'`**: Chạy lại `yarn setup:firebase --useExisting --projectId=<id>` để đảm bảo cả 3 app `.dev`, `.staging`, gốc đều có mặt trong `google-services.json`.
- **Muốn bật thêm dịch vụ Firebase khác (Auth, Firestore, Storage...)**: Cài `@react-native-firebase/<module>`, cập nhật `firebase.json` nếu dùng Firestore/Storage rules, và chạy `firebase deploy --only firestore` / `storage` qua CLI.
