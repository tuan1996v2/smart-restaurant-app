# 🚀 Tuấn's React Native Best Performance Template

> _"Đời dev đã ngắn, đừng tốn thêm 2 tuần setup project từ đầu rồi lại ngồi gãi đầu tự hỏi: 'Ủa sao máy khách giật lag thế nhờ?'"_  
> — **Tuấn**, Senior Mobile Dev đam mê 120 FPS ☕

<p align="center">
  <a href="https://reactnative.dev"><img src="https://img.shields.io/badge/React%20Native-0.88.1%20(New%20Arch)-61DAFB?style=for-the-badge&logo=react" alt="React Native 0.88.1" /></a>
  <a href="https://reactnative.dev"><img src="https://img.shields.io/badge/Architecture-Fabric%20%2B%20Nitro%20%2B%20Expo%20SDK%2058-764ABC?style=for-the-badge" alt="Architecture Fabric + Nitro + Expo SDK 58" /></a>
  <a href="./docs/OBSERVABILITY.md"><img src="https://img.shields.io/badge/Tracking-Crashlytics%20%2B%20Flight%20Recorder-FF6D00?style=for-the-badge&logo=firebase" alt="Crashlytics + Flight Recorder" /></a>
  <a href="./remote_config.json"><img src="https://img.shields.io/badge/Remote%20Config-Liquid%20Glass%20Gate-00B8D4?style=for-the-badge&logo=firebase" alt="Remote Config Liquid Glass Gate" /></a>
  <a href="https://docs.swmansion.com/react-native-reanimated/"><img src="https://img.shields.io/badge/Reanimated-4.8%20Worklets-E91E63?style=for-the-badge" alt="Reanimated 4.8" /></a>
  <a href="https://zustand-demo.pmnd.rs"><img src="https://img.shields.io/badge/State-Zustand%205.x-orange?style=for-the-badge" alt="Zustand 5" /></a>
  <a href="https://shopify.github.io/flash-list/"><img src="https://img.shields.io/badge/Lists-FlashList%202.x-00D924?style=for-the-badge" alt="FlashList 2" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-Strict%20Mode-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript Strict" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg?style=for-the-badge" alt="License: MIT" /></a>
  <a href="https://github.com/tuan1996v2/react-native-template-best-performance/actions"><img src="https://img.shields.io/badge/CI-Passing-brightgreen?style=for-the-badge&logo=githubactions" alt="CI Status" /></a>
</p>

> [!IMPORTANT]
> ### 🔥 SIÊU TÍNH NĂNG ĐỘC QUYỀN: PRODUCTION OBSERVABILITY & OFFLINE FLIGHT RECORDER ("HỘP ĐEN MÁY BAY")
> **Khách hàng báo "app lỗi rồi em ơi" nhưng không nhớ bấm gì, đang mất mạng, không chụp màn hình?** Template này giải quyết triệt để ngay từ ngày đầu:
> - 🛰️ **3 Lớp Truy Vết Chuẩn Production (`src/libs/observability/`)**: **Firebase Crashlytics** (miễn phí 100%, bắt cả Native + JS Crash) + **Firebase Analytics** (tự động track mọi màn hình & hành động) + **MMKV Offline Flight Recorder** (hộp đen lưu 100 sự kiện gần nhất với tốc độ micro-giây, **không mất dấu vết kể cả khi mất mạng**) + **Pluggable Sentry Adapter**.
> - 🔒 **PII Scrubber Tự Động**: Mọi `password`, `token`, `authorization`, `Bearer ...`, `cookie`, `otp` đều bị che sạch trước khi ghi xuống máy hay đẩy lên Cloud.
> - 🧪 **Giao Diện Hộp Đen Cho Tester & Cổng Bí Mật Production**: Màn hình `FlightRecorderScreen` chuẩn iOS/Android hiện đại, lọc nhanh theo `Lỗi / Màn hình / API`, **1 chạm `Copy gửi Dev`** ra JSON đầy đủ lịch sử trước crash — thậm chí trên bản **Production** chỉ cần **chạm 5 lần vào dòng Version** là mở được hộp đen trên máy khách!
> - 🚦 **Firebase Remote Config + iOS Liquid Glass App Gate**: Bật/tắt **Bảo trì hệ thống** hoặc **Ép cập nhật phiên bản** từ xa bằng 2 JSON key gọn nhẹ (`maintenance_config`, `force_update_config`), tự động khoá & mở khoá real-time không cần ra bản build mới!
>
> 👉 Xem kiến trúc chi tiết tại [docs/OBSERVABILITY.md](./docs/OBSERVABILITY.md).

---

## ⚡ Tại sao bạn nên clone template này thay vì tự setup từ đầu?

Bạn chuẩn bị nhận một dự án React Native mới và sắp sửa:

1. 🥱 Chạy `npx @react-native-community/cli init` rồi dính lỗi build CocoaPods / Gradle kinh điển?
2. 🤯 Cài thêm Navigation, Reanimated, Theme, i18n, Storage, FCM, Splash... và mất trắng 3-5 ngày chỉ để giải quyết xung đột dependency?
3. 📉 Cắm vào máy Android cỏ 2-3 triệu rồi sốc nhiệt khi thấy FPS drop từ 60 xuống 18 vì code dính re-render thừa vô tội vạ?
4. 🕵️ Cần soi HTTP request mà Flipper sập, Charles Proxy thì đòi cài chứng chỉ SSL lằng nhằng?
5. 💥 App đột ngột crash trắng màn hình khiến khách hàng đánh giá 1 sao mà không biết lỗi ở đâu?

**DỪNG LẠI NGAY! Hãy để template này cứu rỗi thanh xuân của bạn.**

Đây là bộ **Starter Template React Native 0.88+ New Architecture (Fabric, Nitro Modules & Expo Modules SDK 58)** được đúc kết từ nhiều năm chinh chiến thực tế, tối ưu đến từng byte bộ nhớ và từng frame hình, với triết lý: **Clone về là chạy — Code là ra sản phẩm — Máy cỏ vẫn mượt 120 FPS.**

> 📋 Xem danh sách rủi ro sau nâng cấp, nợ kỹ thuật và lộ trình tối ưu P0 → P2 tại [TODO.md](./TODO.md).

---

## 💎 Bảng tính năng nổi bật — Điểm sáng kiến trúc

| Tính năng nổi bật                            | Giá trị mang lại cho dự án                                                                                                                                                                                                                                                                                                     | Trạng thái |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--------: |
| 🔥 **Production Observability & Flight Recorder** | **Siêu tính năng số 1!** Hộp đen MMKV lưu 100 breadcrumbs gần nhất (Navigation, API, Lifecycle, Error) ngay cả khi **offline**, đồng bộ **Firebase Crashlytics** (miễn phí 100%) + **Firebase Analytics** + **PII Scrubbing** tự che token/password + **Pluggable Sentry Adapter**. Giao diện Timeline cho Tester kèm nút **Copy gửi Dev 1 chạm** & chạm 5 lần Version mở ngay trên Production! |     ✅     |
| 🚦 **Remote Config & iOS Liquid Glass Gate** | Điều khiển **Bảo trì hệ thống** và **Ép cập nhật phiên bản (Semver)** từ xa qua **Firebase Remote Config** chỉ với **2 JSON key** (`maintenance_config`, `force_update_config`). Giao diện Liquid Glass Blur chuẩn iOS mới (hỗ trợ cả Android & Tablet), tự động mở khoá real-time qua `onConfigUpdate` + nút **Kiểm tra lại**. |     ✅     |
| 🕵️ **In-App Requests Inspector (Local Lib)** | Soi full traffic HTTP/HTTPS trực tiếp ngay trong app (REST API, request/response payload, latency ms, status 2xx/4xx/5xx). Bong bóng nổi kéo thả hít mép, **Copy cURL 1 chạm**, bóc tách Bearer token, search & filter siêu tốc — hoàn toàn zero external dependency (`src/libs/requests-inspector/`). |     ✅     |
| 🚀 **React Native 0.88.1 New Architecture**  | Bật sẵn **Fabric Renderer**, **TurboModules / Nitro Modules 0.37** & **Expo Modules SDK 58** (Shared Animation Backend, W3C EventTarget, iOS `SceneDelegate`, Android Edge-to-Edge). Tốc độ native JSI trực tiếp, không phụ thuộc Bridge cũ kỹ. |     ✅     |
| ⚡ **Zero Re-render Architecture**           | Áp dụng triệt để Reanimated 4 Worklets, `useImperativeHandle`, `memo` comparators. Countdown OTP, Timer quay phim, Draggable HUD chạy 100% trên UI Thread — JS Thread rảnh rỗi tuyệt đối!                                                                                                                                      |     ✅     |
| 📊 **Real-time DevHUD (UI/JS FPS, Jank, TTFD/TTI)** | Widget nổi hợp nhất đo **UI Thread FPS (60/120Hz)**, **JS Thread FPS**, **Jank / Dropped Frames (>20ms)**, **JS Boot**, **TTFD** và **TTI** chuyển màn thực tế. Kéo thả tự do, tap mở rộng xem chi tiết và **Copy 1 chạm**, zero re-render JS! |     ✅     |
| 🧩 **Interactive Component Gallery**         | Màn hình tra cứu & test trực tiếp toàn bộ UI/UX components trong repo (3D Buttons, Ripple Touch, Modals, DevTools...). Phân loại trực quan, demo live tương tác tức thì!                                                                                                                                                       |     ✅     |
| 🛡️ **Zero-Dependency Error Boundary**        | Khi có lỗi render JS bất ngờ, thay vì sập app văng ra màn hình chính, app tự động kích hoạt **Crash Recovery Screen** hiển thị chi tiết stack trace, nút Copy Crash Log và Thử lại / Khởi động lại app an toàn.                                                                                                                |     ✅     |
| 🔑 **Universal Permission Rationale Modal**  | Modal xin quyền hệ thống (Camera, Micro, Thư viện, Thông báo) giao diện cao cấp, giải thích lý do trước khi kích hoạt native prompt. Tự động hỗ trợ mở App Settings nếu quyền bị từ chối vĩnh viễn.                                                                                                                            |     ✅     |
| 🛠️ **Scaffolding Screen Generator**          | Lệnh thần thánh `yarn gen:screen <ScreenName>` sinh mã tự động cả màn hình, styles chuẩn Responsive, Dark/Light theme, tự add route navigation và i18n trong **0.5 giây**!                                                                                                                                                     |     ✅     |
| 🎨 **Theme System 3 Trạng thái**             | Hỗ trợ ☀️ **Sáng (Light)**, 🌙 **Tối (Dark)** và ⚙️ **Hệ thống (Auto)** thông minh theo `Appearance`. Đổi theme mượt mà toàn diện không giật cục với floating switch capsule.                                                                                                                                                  |     ✅     |
| 💬 **Chat Toast Aggregator (>150 msg/min)**  | Thuật toán gom cụm thông báo chat cực hạn kiểu Zalo: sliding window, per-group tracking, burst detection, mention xuyên throttle — không bao giờ spam tràn ngập màn hình.                                                                                                                                                      |     ✅     |
| 📱 **Responsive Scaling 100%**               | Bộ hàm `s()`, `vs()`, `ms()`, `fs()` quy chuẩn theo chuẩn iPhone 14, tự động co giãn hoàn hảo trên mọi kích thước màn hình từ iPhone SE đến iPad/Tablet.                                                                                                                                                                       |     ✅     |
| 🚀 **FlashList 2.x & SuperGallery**          | Danh sách lướt cuộn 120 FPS tải hàng ngàn items không drop frame. Trình xem ảnh full-screen pinch-to-zoom + swipe dismiss không re-render parent.                                                                                                                                                                              |     ✅     |
| 🔢 **Premium OTP System**                    | 4 style OTP đẳng cấp (Classic, Apple, Dashed, Revolt), SMS Auto-fill, Countdown Reanimated chạy 100% trên UI thread.                                                                                                                                                                                                            |     ✅     |
| 🛡️ **App Store & Google Play Compliance Guard** | Tích hợp sẵn [app-store-compliance](https://github.com/mjmirza/app-store-compliance) qua `yarn compliance`, VS Code Task (`Shift+Cmd+R`) & Antigravity Skill (`.agents/skills/app-store-compliance`) — tự động clone nếu máy chưa có và quét rủi ro bị Apple / Google từ chối trước khi submit! |     ✅     |
| 🤖 **Built-in AI Agent Skills**              | Tích hợp sẵn `.agents/skills/rn-best-performance-dev` + `firebase-bootstrap` + `app-store-compliance` giúp Antigravity, Cursor, Claude Code tự setup Firebase 0 chạm, sinh mã chuẩn kiến trúc template 100% và kiểm duyệt Store trước khi phát hành. |     ✅     |
| 🏢 **Super App Ready Foundation**            | Tách biệt **Encrypted `secureStorage`** (AES MMKV riêng cho Auth Token) vs `publicStorage`, **Design System Core** (`Tokens`, `AppText`, `AppHeader`, `EmptyState`), **Analytics Facade + Crash Reporting Hook**, **Feature Flags + Offline / Force-Update / Maintenance Gates**, và **Feature-Sliced Reference Module** (`src/features/auth/`). |     ✅     |

---

## 📊 Đối Chiếu Kiến Trúc Thực Tế (Architecture & Tooling Comparison)

Bảng đối chiếu dựa trên các giải pháp kỹ thuật cụ thể đã tích hợp sẵn trong repo:

| Tiêu chí kỹ thuật      | Setup mặc định thông thường (`react-native init`)                  | Template này (`react-native-template-best-performance`)                     | Lợi ích thực tế                                                              |
| :--------------------- | :----------------------------------------------------------------- | :-------------------------------------------------------------------------- | :--------------------------------------------------------------------------- |
| **Tracking & Crash Production** | Mù thông tin khi khách gặp lỗi, phải tự gắn Sentry/Crashlytics từng màn | **Observability 3 lớp + MMKV Flight Recorder + PII Scrubbing** (`src/libs/observability/`) | Tự động ghi 100 bước thao tác offline, gửi Crashlytics + Analytics miễn phí 100%, Tester copy JSON gửi Dev trong 1 chạm |
| **Điều khiển App từ xa** | Muốn bảo trì hoặc ép update phải tự viết API + màn hình chặn từ đầu | **Firebase Remote Config (2 JSON key) + iOS Liquid Glass Gate** (`remote_config.json`) | Khoá/mở khoá Bảo trì & Force Update theo Semver real-time từ Firebase Console, tự mở khoá khi tắt cờ |
| **Kiến trúc Native**   | Cấu hình mặc định, thường tắt Fabric do xung đột Pods              | **Fabric + Nitro Modules 0.37 + Expo Modules SDK 58 bật sẵn**               | Truy cập JSI trực tiếp, hỗ trợ iOS `SceneDelegate`, Android Edge-to-Edge, `expo-image` cache native |
| **Soi HTTP Traffic**   | Phụ thuộc Flipper (dễ crash/bị deprecate) hoặc Charles Proxy       | **In-App Requests Inspector tích hợp sẵn** (`src/libs/requests-inspector/`) | Soi payload, copy cURL 1 chạm, bóc Bearer token trực tiếp trên màn hình app  |
| **Giám sát FPS & Lag** | Cắm dây qua Metro Profiler / Xcode Instruments                     | **Draggable DevHUD tích hợp sẵn** (`src/components/portals/FpsHUD.tsx`)     | Đo **UI FPS + JS FPS + Jank (>20ms) + JS Boot + TTFD/TTI** theo thời gian thực không gây re-render |
| **Hiển thị Danh Sách** | `FlatList` mặc định (dễ drop frame khi danh sách dài)              | **`@shopify/flash-list` 2.x (`getItemType` + `drawDistance={600}` + `scrollEventThrottle={8}`)** | Tách recycle pool theo layout, giữ vững 60–120 FPS (ProMotion & Android 120Hz) |
| **Core UI Kit & RAM máy yếu** | Component bọc nặng, `Image` RN tốn RAM, `StyleSheet.create` chạy lặp | **Zero-Overhead Fast-Path (`AppImage`, `AppPress`), `WeakMap` Style Cache, `decodeFormat="rgb"`, Unified Toast** | Giảm ~50% RAM bitmap trên Android, 0 View/SharedValue thừa trong list, chạy mượt trên máy 2–4GB RAM |
| **Animation & Timer**  | `Animated` core hoặc `useState` đếm ngược                          | **Reanimated 4.x Worklets & AnimatedTextInput**                             | Đếm ngược OTP, timer ghi hình cập nhật 100% trên UI Thread, zero re-render   |
| **Xử lý Crash JS**     | Văng trắng màn hình hoặc popup RedBox dev                          | **Error Boundary & Crash Recovery Screen** (`src/libs/error-boundary/`)     | Bắt lỗi render, hiển thị stack trace kèm nút Copy Log và Thử lại an toàn     |
| **Tạo Màn Hình Mới**   | Tạo file thủ công, tự import `useStyles`, tự khai báo route & i18n | **Scaffolding CLI** (`yarn gen:screen <Name>`)                              | Tự sinh toàn bộ file, styles responsive, route navigation và i18n trong 0.5s |

---

## 📸 Giao diện thực tế (Screenshots từ Simulator / Real Device)

|                      🕵️ Vũ khí số 1: In-App Network Inspector (Full API Traffic)                       |                        🏠 Trang chủ Bento Grid & Thông số Kỹ thuật                         |
| :----------------------------------------------------------------------------------------------------: | :----------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/00_network_inspector.png" width="360" alt="Full Network Inspector Modal" /> | <img src="docs/screenshots/01_home_screen.png" width="360" alt="Home Screen Bento Grid" /> |
|        _Soi full request/response, Copy cURL 1 chạm, bóc Bearer token, search & filter status_         |             _Bento Grid hiện đại, Tech Specs bar, theme switcher 3 trạng thái_             |

|                      🌐 Network API Simulator (12 Kịch Bản & Stress Blast)                      |                       🚀 FlashList 120 FPS Infinite Feed & Stories                        |
| :---------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/02_network_simulator.png" width="360" alt="Network API Simulator" /> | <img src="docs/screenshots/03_social_feed.png" width="360" alt="FlashList Social Feed" /> |
|              _Mô phỏng 12 kịch bản mạng thực chiến, bong bóng nổi kéo thả hít mép_              |               _Infinite scrolling siêu mượt, story bar Reanimated progress_               |

|                 💬 Realtime Chat & High-Stress Tester (>150 msg/min)                  |                   🔢 Zero Re-render OTP & Bộ đếm UI Thread                    |
| :-----------------------------------------------------------------------------------: | :---------------------------------------------------------------------------: |
| <img src="docs/screenshots/05_chat_simulator.png" width="360" alt="Chat Simulator" /> | <img src="docs/screenshots/04_otp_screen.png" width="360" alt="OTP Screen" /> |
|      _Stress test dội bom tin nhắn, Initial Avatar & Badge chống lỗi font/emoji_      |        _4 phong cách OTP cao cấp, countdown chạy 100% trên UI thread_         |

|                              🪟 Native Bottom Sheet Modal Screen                               |
| :--------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/06_modal_bottom_sheet.png" width="360" alt="Native Bottom Sheet" /> |
|                _Modal solid card bo góc, grabber pill, backdrop tap to dismiss_                |

---

## 🛠️ Scaffolding Generator CLI — Sinh Màn Hình & Feature Module Thần Tốc

Template có sẵn **2 lệnh sinh code tự động** (chạy có tham số hoặc chạy không tham số để nhập trực tiếp từ bàn phím):

```bash
# 1. Sinh nhanh 1 màn hình đơn lẻ trong src/screens/
yarn gen:screen OrderDetail

# 2. Sinh trọn bộ 1 Feature-Sliced Module chuẩn Super App trong src/features/
yarn gen:feature Wallet
```

### ⚡ `yarn gen:screen <Name>` tự động làm 5 việc trong 0.5 giây:
1. 📁 Tạo `src/screens/orderDetail/OrderDetailScreen.tsx` & `.styles.ts` dùng sẵn Design System (`AppScreen`, `AppHeader`, `AppText`, `AppButton`, `Tokens`), `useStyles`, `useRenderLog`, `React.memo`.
2. 🧭 Tự đăng ký import (`@/screens/...`) + route vào `src/navigation/AppNavigation.tsx`.
3. 📐 Tự thêm kiểu tham số vào `src/navigation/types.ts` (`RootStackParamList`).
4. 🌍 Tự chèn key dịch vào cả `src/i18n/locales/vi.json` và `en.json`.
5. ✨ Tự format chuẩn Prettier.

### 🏢 `yarn gen:feature <Domain>` (Khuyên dùng cho Super App nhiều team):
Sinh trọn bộ cấu trúc độc lập tại `src/features/<domain>/`:
- `api/<domain>Api.ts` (gắn sẵn `apiClient`)
- `screens/<Domain>Screen.tsx` & `.styles.ts` (gắn sẵn `AppHeader`, `EmptyState`, `analytics.trackEvent`)
- `index.ts` (Public barrel export duy nhất của module)
- Tự đăng ký Route + Type + Deep Link (`template://<domain>`) + i18n!

Sau khi lệnh chạy xong, bạn chỉ việc điều hướng ngay:

```tsx
NavigationService.navigate('WalletScreen');
```

---

## 📁 Cấu trúc Source Code

```
template/
├── .agents/                   # 🤖 Bộ kỹ năng AI Agent tích hợp
│   └── skills/
│       ├── rn-best-performance-dev/ # Quy chuẩn code, Core UI Kit, zero re-render, git commit
│       ├── firebase-bootstrap/      # 🔥 Tự động tạo Firebase Project, tải config & deploy Remote Config
│       └── app-store-compliance/    # 🛡️ Skill kiểm duyệt Apple App Store & Google Play trước khi submit
├── scripts/                   # 🛠️ Bộ công cụ tự động hóa phát triển
│   ├── genScreen.js           #     Sinh màn hình đơn chuẩn Design System (yarn gen:screen)
│   ├── genFeature.js          #     Sinh Feature-Sliced Module Super App (yarn gen:feature)
│   ├── switchEnv.js           #     Multi-env switcher đa HĐH dev/staging/prod
│   ├── bumpVersion.js         #     Đồng bộ Version & Build Number Android + iOS + Env
│   ├── pruneModules.js        #     Gỡ gọn module tùy chọn + deps (yarn modules:prune)
│   ├── complianceCheck.js     #     🛡️ Auto-clone & chạy App Store / Google Play Compliance Guard
│   ├── initProject.js         #     Đổi tên App / Bundle ID / Scheme (yarn init:project)
│   └── setupFirebase.js       #     🔥 Zero-Touch Firebase Bootstrap (yarn setup:firebase)
├── docs/                      # 📚 Tài liệu & screenshots thực tế
│   ├── OBSERVABILITY.md       #     🔥 Hướng dẫn kiến trúc Tracking, Crashlytics, Flight Recorder & Remote Config
│   └── screenshots/           #     Ảnh chụp màn hình từ Simulator/Device
├── remote_config.json         # 🚦 Template 2-key JSON cho Firebase Remote Config (Bảo trì & Force Update)
├── firebase.json              # 🔥 Cấu hình Firebase (FCM, Crashlytics, Remote Config template)
├── App.tsx                    # 🏠 Entry point — sạch sẽ, bao bọc bởi AppProvider
├── index.js                   # 📌 Đăng ký app + JS Cold Start marker + FCM Background Handler
│
├── src/
│   ├── api/                   # 🌐 API Layer
│   │   ├── apiClient.ts       #     Axios client (Bearer, 401 Refresh Queue, ApiError, Inspector, Auto Breadcrumb)
│   │   └── endpoints.ts       #     Danh sách API endpoints
│   │
│   ├── firebase/              # 🔥 Firebase Modular SDK v27.2 Services
│   │   ├── analyticsService.ts#     Auto Screen/Event Tracking & User ID sync
│   │   ├── remoteConfigService.ts # 2-key JSON Force Update & Maintenance (Real-time onConfigUpdate)
│   │   └── fcmService.ts      #     Push Notifications & Foreground local notification
│   │
│   ├── features/              # 🏢 Kiến trúc Feature-Sliced (Super App Modules)
│   │   └── auth/              #     Reference slice chuẩn: api/, screens/LoginScreen, index.ts
│   │
│   ├── storage/               # 🔐 MMKV v4 Nitro Storage
│   │   └── mmkv.ts            #     Tách riêng publicStorage & encrypted secureStorage (AES)
│   │
│   ├── assets/                # 🎨 Tài nguyên tĩnh
│   │   ├── icon/              #     ✨ SVG Icon System (react-native-svg, độc lập, không lỗi font)
│   │   ├── images/            #     Hình ảnh tĩnh
│   │   └── logo.png           #     Logo ứng dụng
│   │
│   ├── components/            # 🧩 Components tái sử dụng
│   │   ├── portals/           #     Components toàn cục treo trên root
│   │   │   ├── AppProvider.tsx         # Provider tổng: Observability, Analytics, RemoteConfig, ErrorBoundary, HUD...
│   │   │   ├── OfflineBanner.tsx       # 📡 Banner cảnh báo mất kết nối mạng toàn cục
│   │   │   ├── AppGateOverlay.tsx      # 🚦 Modal iOS Liquid Glass cho Force Update & Maintenance Mode
│   │   │   ├── FpsHUD.tsx              # 📊 Draggable DevHUD đo UI/JS FPS, Jank, Boot, TTFD/TTI + Copy Screen
│   │   │   ├── CrashTestFloatingButton.tsx # 🧪 Nút nổi giả lập Native/JS/Non-Fatal Crash (chỉ bật ở Dev)
│   │   │   ├── ButtonSwitchTheme.tsx   # 🎨 Floating pill chuyển 3 chế độ Theme
│   │   │   ├── GlobalLoadingComponent  # Loading overlay chặn tương tác toàn app
│   │   │   └── alert/                  # Custom Alert (tự stack dọc khi > 2 nút chuẩn iOS) + Toast system
│   │   │
│   │   └── ui/                #     UI Kit hiệu năng cao (Design System — tối ưu máy yếu & RAM thấp)
│   │       ├── appText/       #     Typography chuẩn (variant/color/weight, maxFontSizeMultiplier)
│   │       ├── appHeader/     #     Header màn hình dùng chung (back button, subtitle, safeTop)
│   │       ├── emptyState/    #     Trạng thái rỗng / lỗi / bảo trì có CTA button
│   │       ├── appScreen/     #     Khung màn hình chuẩn, tự tính safe area insets (hoisted DEFAULT_EDGES)
│   │       ├── appButton/     #     Button 3D với depth effect, spring physics, loading & accessibility
│   │       ├── appPress/      #     Pressable debounce + ripple; có Fast-path `disableAnimation` (0 SharedValue) cho FlashList
│   │       ├── appImage/      #     Ảnh `expo-image` có Auto Fast-path (1 ExpoImage, native placeholder, `decodeFormat="rgb"`)
│   │       ├── appProgress/   #     📊 Thanh tiến độ + `%` chạy 100% UI Thread Reanimated (0 React re-renders)
│   │       ├── appVideo/      #     🎬 Trình phát Video tái sử dụng (`react-native-video` v7 Nitro Modules)
│   │       ├── appTextInput/  #     AppTextInput (label memo độc lập) + AppInputSearch (Dark/Light Mode)
│   │       ├── skeleton/      #     Skeleton shimmer hỗ trợ Dark/Light Mode + tự cancelAnimation khi unmount
│   │       ├── superGallery/  #     🖼️ Full-screen image viewer (`expo-image` + pinch-to-zoom + safe-area)
│   │       ├── superBanner/   #     Carousel parallax (`expo-image` + `useWindowDimensions` + `onPressItem`)
│   │       ├── swipeItem/     #     🖐️ Swipeable Item 0 re-render (đo bằng SharedValue, tự reset khi recycle)
│   │       ├── cameraViewfinder/ #  🔍 Khung quét QR/Barcode độc lập (GPU `translateY` scan line)
│   │       ├── countdown/     #     ⏱️ Đếm ngược 100% UI thread + sync background
│   │       ├── recordingTimer/#     🔴 Đồng hồ quay phim 100% UI thread (`useAnimatedReaction`)
│   │       └── toast/         #     💬 Hệ thống Toast hợp nhất (`ToastContainer` phục vụ cả `toast.*` & `ChatToastManager`)
│   │
│   ├── libs/                  # 📦 Thư viện nội bộ độc lập (Local Libraries)
│   │   ├── observability/     #     🔥 Hộp đen Flight Recorder (MMKV) + PII Scrubber + Crashlytics & Sentry Adapter
│   │   ├── requests-inspector/#     🕵️ In-app Network Inspector (Floating bubble, cURL copy, token copy)
│   │   ├── error-boundary/    #     🛡️ Local Error Boundary & Crash Recovery Screen
│   │   └── permissions/       #     🔑 Universal Permission Rationale Modal & Hook
│   │
│   ├── navigation/            # 🧭 Điều hướng
│   │   ├── AppNavigation.tsx  #     Stack navigator (React Navigation v8 Static API) + Auto Tracking & TTFD/TTI
│   │   └── NavigationService  #     navigate(), push(), replace(), back() — gọi ở mọi nơi
│   │
│   ├── screens/               # 📱 Màn hình ứng dụng
│   │   ├── home/              #     Trang chủ Bento Grid, Tech Specs, ChatDemo, Settings, WebView, 5-tap QA Trigger
│   │   ├── settings/          #     ⚙️ Cài Đặt & Bảo Mật (FaceID/Vân tay MMKV AES, DevTools Overlays, Theme/Ngôn ngữ, Tải file % 0 re-render, Dọn Cache)
│   │   ├── map/               #     🗺️ Bản Đồ & Chỉ Đường 100% Free (Leaflet + OSM/Esri + Photon/Nominatim/Open-Meteo + OSRM + GPS, prune qua @module:map)
│   │   ├── webview/           #     🌐 WebView nội bộ (`react-native-webview`) + `AppProgressBar` + Back/Forward/Reload
│   │   ├── diagnostics/       #     🔥 FlightRecorderScreen — Nhật ký hộp đen Timeline & 1-Tap Copy JSON gửi Dev
│   │   ├── componentGallery/  #     🧩 Thư viện tra cứu & demo toàn bộ UI components
│   │   ├── networkSimulator/  #     🌐 Mô phỏng 12 kịch bản API thực tế + Concurrent Blast
│   │   ├── chatDemo/          #     💬 Màn hình chat 1v1 & nhóm thực chiến
│   │   ├── chatSimulator/     #     🧪 Giả lập dội bom tin nhắn (>150 msg/min)
│   │   ├── camera/            #     📸 Modern Camera & VideoScreen (`expo-camera` + `AppVideoPlayer`, Zoom/Lens, Timer, Grid, Flash/Torch)
│   │   ├── qrScan/            #     🔍 QR/Barcode Scanner (`expo-camera` + `expo-image-picker` Android Photo Picker, Flash)
│   │   ├── otp/               #     🔢 Premium OTP input (4 styles, Zero re-render timer)
│   │   └── swipeable/         #     🖐️ FlashList 120 FPS + Swipe-to-action
│   │
│   ├── store/                 # 🗃️ State Management (Zustand 5 + MMKV v4 Persist)
│   │   ├── useAuthStore       #     Auth session (persisted vào Encrypted secureStorage)
│   │   ├── useFeatureFlagStore#     Feature flags + isOffline + Maintenance + ForceUpdate gates
│   │   ├── useLoadingStore    #     Global loading ref-counter (gọi được ngoài component)
│   │   ├── useNavigationStore #     Track màn hình hiện tại + thời gian chuyển ms
│   │   └── useThemeStore      #     Theme state: 'light' | 'dark' | 'system' (persisted)
│   │
│   ├── theme/                 # 🎨 Design System
│   │   ├── Colors.ts          #     Theme tokens (light / dark)
│   │   ├── Responsive.ts      #     Scale functions: s(), vs(), ms(), fs()
│   │   └── useStyles.ts       #     Hook tạo styles reactive theo theme (WeakMap cache theo factory + mode)
│   │
│   ├── types/                 # 📝 TypeScript types
│   └── utils/                 # 🔧 Utilities
```

---

## 🚀 Bắt đầu nhanh

### Yêu cầu môi trường

- **Node.js** >= 22.11.0
- **Yarn** (khuyến nghị)
- **Xcode** (cho iOS) / **Android Studio** (cho Android)
- Đã hoàn tất [React Native Environment Setup](https://reactnative.dev/docs/set-up-your-environment)

### 1️⃣ Clone & Cài đặt

```bash
# Clone repo về máy
git clone <repo-url> my-awesome-app
cd my-awesome-app

# Cài đặt toàn bộ dependencies
yarn install

# Cấu hình Node cho Xcode (bước này cực quan trọng trên macOS! ⚠️)
echo "export NODE_BINARY=$(which node)" > .xcode.env.local
```

### 2️⃣ Cài đặt CocoaPods (iOS)

```bash
bundle install                    # Cài Ruby bundler lần đầu
bundle exec pod install           # Cài native pods
```

### 3️⃣ Chạy ứng dụng

```bash
# Khởi động Metro bundler
yarn start

# --- Mở một tab terminal mới ---

# 🍎 Chạy trên iOS Simulator (tự động chuyển môi trường Dev)
yarn ios

# 🤖 Chạy trên Android Emulator (tự động chuyển môi trường Dev + adb reverse 8081)
yarn android
```

> 💡 **Cơ chế đổi môi trường mới (`scripts/switchEnv.js` + Native Flavors):**
> - Lệnh `yarn ios` / `yarn android` / `yarn android:staging` / `yarn android-live` tự động gọi `scripts/switchEnv.js` để cập nhật `src/env/index.tsx` và đồng bộ `google-services.json` / `GoogleService-Info.plist` (nếu có trong `src/env/config/<env>/`) mà **không làm bẩn file native trên Git**.
> - Android sử dụng sẵn **3 Product Flavors** (`dev` suffix `.dev`, `staging` suffix `.staging`, `prod`) giúp cài song song cả 3 bản trên cùng 1 máy. iOS có sẵn 3 file `ios/Config/{Dev,Staging,Prod}.xcconfig`.
> - Khi cần tăng version release cho cả 2 nền tảng cùng lúc, chỉ cần chạy: `yarn version:bump 1.2.0 15`.

### 4️⃣ Khởi tạo dự án thật & Tự động hóa Firebase (Zero-Touch)

> ⚠️ **Thứ tự bắt buộc:** Phải **đổi tên App & Bundle ID / Application ID của dự án mới trước**, rồi **mới tạo Firebase Project & Apps theo đúng ID vừa đổi** (tránh tạo nhầm bằng ID mẫu `com.tuanos.tuancore`).

Bạn có 2 cách thực hiện:

#### 🤖 Cách 1 (Khuyên dùng): Giao toàn bộ cho AI Agent
1. Mở Terminal chạy đúng **1 lệnh duy nhất** để đăng nhập Google/Firebase:
   ```bash
   firebase login
   ```
2. Mở AI Assistant (Antigravity, Cursor, Claude Code...) và nhắn đúng 1 câu:
   > *"Đổi tên dự án thành **MySuperApp**, bundleId **com.company.mysuperapp**, scheme **mysuperapp**, sau đó tự động setup toàn bộ Firebase giúp tôi"*

AI sẽ tự đọc skill [`.agents/skills/firebase-bootstrap/SKILL.md`](./.agents/skills/firebase-bootstrap/SKILL.md) và tự động chạy đúng thứ tự: **đổi tên + Bundle ID trước (`yarn init:project`) → tạo Firebase mặc định theo ID app (`com-company-mysuperapp`) + tải configs + deploy Remote Config sau (`yarn setup:firebase`)**. Nếu Project ID bị trùng toàn cầu, AI sẽ báo để bạn tự chọn ID khác (không tự ý đổi hay thêm hậu tố).

#### 💻 Cách 2: Tự chạy qua CLI (hoặc bấm `Shift + Cmd + R` trong VS Code / Cursor)

```bash
# Bước 1 (Bắt buộc làm trước): Đổi tên App, Bundle ID, Application ID & Deep Link Scheme
yarn init:project

# Bước 2: Đăng nhập & tự động khởi tạo toàn bộ Firebase theo Bundle ID mới
firebase login
yarn setup:firebase

# (Tuỳ chọn) Các cờ nâng cao của setup:firebase:
# yarn setup:firebase --useExisting --projectId="existing-id"              # Dùng Project có sẵn
# yarn setup:firebase --devProjectId="my-app-dev" --projectId="my-app-prod" # Tách riêng Project Dev & Prod
# yarn setup:firebase --dryRun                                              # Xem trước kế hoạch, không thay đổi cloud

# Bước 3: Xem và gỡ các module demo nặng không dùng tới (Camera, QR, Chat, Social...)
yarn modules:list
yarn modules:prune --remove=camera,qr-scan   # hoặc --core-only để giữ đúng phần lõi

# Bước 4: Cài lại deps & Pods sau khi prune
yarn install && yarn pod
```

> 🔥 **`yarn setup:firebase` tự động làm những gì?**
> 1. Tạo Firebase Project mới **mặc định lấy theo Bundle ID của app** (`com.company.mysuperapp` → `com-company-mysuperapp`, bấm Enter là chạy; nếu trùng ID toàn cầu sẽ báo bạn tự nhập ID khác, tuyệt đối không tự thêm ký tự cuối) và ghi `.firebaserc`.
> 2. Tạo đủ **6 Firebase Apps** (Android & iOS cho cả 3 môi trường `.dev`, `.staging`, gốc).
> 3. Tải đủ 6 file `google-services.json` & `GoogleService-Info.plist` vào `src/env/config/{development,staging,production}/` và đồng bộ bản `dev` ra `android/app/` & `ios/`.
> 4. Cập nhật `storeUrlAndroid` trong `remote_config.json`, `src/firebase/remoteConfigService.ts` và `__tests__/remoteConfig.test.ts`.
> 5. Deploy sẵn 2 parameter **`maintenance_config`** & **`force_update_config`** từ `remote_config.json` lên Firebase Remote Config.
>
> *(Lưu ý: Android FCM, Remote Config, Crashlytics và Analytics chạy ngay lập tức. Riêng iOS Push Notification trên máy thật/App Store chỉ cần upload thêm file APNs Key `.p8` từ Apple Developer Portal vào Firebase Console → Cloud Messaging).*

### 5️⃣ Bật phím tắt chạy nhanh toàn bộ Scripts (`Shift + Cmd + R` trên VS Code / Cursor)

Template đi kèm sẵn danh sách task nhanh (có popup nhập tên cho `gen:screen`, `gen:feature`, `version:bump`). Để bấm **`Shift + Cmd + R`** bung ngay menu chọn lệnh:
1. Mở Command Palette (`Cmd + Shift + P`) → **`Preferences: Open Keyboard Shortcuts (JSON)`**
2. Thêm:
   ```json
   {
     "key": "shift+cmd+r",
     "command": "workbench.action.tasks.runTask"
   }
   ```

---

## 🎯 Chi tiết các "Vũ khí hạng nặng"

### 🔥 1. Production Observability, Crashlytics & Offline Flight Recorder ("Hộp đen máy bay")

Nằm tại `src/libs/observability/` và `src/screens/diagnostics/FlightRecorderScreen.tsx` (xem tài liệu đầy đủ tại [docs/OBSERVABILITY.md](./docs/OBSERVABILITY.md)). Đây là hệ thống truy vết lỗi chuẩn Production giúp đội Dev **định vị nguyên nhân crash chỉ trong vài giây** mà không tốn phí vận hành:

```text
Auto-Instrumentation (Navigation • API Client • AppState • Auth • ErrorBoundary • Global ErrorUtils)
        │
        ▼
  PII Scrubber (Tự động che password, token, authorization, Bearer ..., cookie, otp)
        │
        ├──► Layer 1: Local Flight Recorder (MMKV v4 Ring Buffer — 100 sự kiện gần nhất, chạy cả Offline)
        │             └─ Tự động lưu Phiên Hiện Tại & Phiên Trước (gắn cờ CRASHED nếu vừa văng app)
        │             └─ Màn hình Timeline hiện đại cho Tester + Nút "Copy gửi Dev" (JSON) 1 chạm
        │
        ├──► Layer 2: Firebase Crashlytics + Analytics (Miễn phí 100%, Native + JS Crash, Logs & Custom Keys)
        │             └─ Mặc định tắt ở Debug (!__DEV__ & crashlytics_debug_enabled: false) để không rác Dashboard
        │
        └──► Layer 3: Pluggable Sentry Adapter — cắm thêm @sentry/react-native chỉ bằng 1 dòng code
```

- **Tự động gắn dấu vết toàn app (Zero Boilerplate)**:
  - `NAV`: tự ghi mọi lần chuyển màn (`AppNavigation.tsx`) và tự đẩy `screen_view` lên Firebase Analytics.
  - `API`: tự ghi `method`, `url`, `status`, `durationMs` của mọi request thành công/thất bại (`apiClient.ts`) mà không lưu body/header nhạy cảm.
  - `LIFECYCLE` & `AUTH`: tự ghi chuyển trạng thái `active/background`, cảnh báo bộ nhớ OS, đồng bộ `userId` khi login/logout.
  - **3 tầng bắt Crash JS + Native**: React `ErrorBoundary` + `ErrorUtils.setGlobalHandler` + `logger.error` + Firebase Crashlytics Native SDK.
- **Trải nghiệm chuẩn QA / Tester**:
  - Mở trực tiếp từ thẻ **Flight Recorder** ở bản Dev/Dev-Release, hoặc **chạm 5 lần liên tiếp vào dòng Version** ở cuối `HomeScreen` ngay trên bản **Production** để lấy log từ máy khách hàng.
  - Giao diện Timeline sạch đẹp (chuẩn iOS/Android mới), có bộ lọc thân thiện (`Tất cả`, `Lỗi`, `Màn hình`, `API`, `Thao tác`), stack trace tự rút gọn URL bundle và nút **Copy gửi Dev** 1 chạm.
  - Kèm nút nổi **Giả lập Crash (`CrashTestFloatingButton`)** chỉ bật ở `__DEV__ || IS_DEV` cho phép QA test nhanh cả **Native Crash**, **JS Fatal Crash** và **Non-Fatal Error**.

### 🚦 2. Firebase Remote Config (2-Key JSON) & iOS Liquid Glass App Gate

Nằm tại `src/firebase/remoteConfigService.ts`, `remote_config.json` và `src/components/portals/AppGateOverlay.tsx`.

- **Thiết kế 2 JSON key siêu gọn, bật/tắt an toàn không sợ thiếu trường**:
  - `maintenance_config`: `{ "enabled": false, "title": "...", "message": "..." }`
  - `force_update_config`: `{ "enabled": false, "minVersion": "1.0.0", "title": "...", "message": "...", "storeUrlIos": "...", "storeUrlAndroid": "..." }`
- **Real-time Khoá & Tự Động Mở Khoá**: Lắng nghe `onConfigUpdate` trực tiếp từ Firebase Remote Config + tự kiểm tra lại khi quay về foreground (`AppState`), kèm nút **Kiểm tra lại** trên màn hình khoá để người dùng tự mở khoá ngay khi bảo trì xong.
- **Giao diện iOS Liquid Glass cao cấp**: Kết hợp `BlurView` + `LinearGradient` bo góc mềm mại, tự co giãn đẹp trên cả Phone lẫn Tablet (`maxWidth: 420`), chặn nút Back cứng Android và hiển thị so sánh phiên bản hiện tại vs phiên bản tối thiểu.

### 🕵️ 3. In-App Requests Inspector (Local Library)

Nằm tại `src/libs/requests-inspector/` (đã được bóc tách và tích hợp trực tiếp, không phụ thuộc npm ngoài). Cả `RequestsInspector`, `FpsHUD`, `CrashTestFloatingButton`, `ButtonSwitchTheme` và `Reactotron` đều tự động bật khi `__DEV__ || IS_DEV` (theo `src/env/index.tsx`) để test được cả trên bản **Dev Release**, trong khi `logger` vẫn chỉ ghi console ở `__DEV__`:

- **Tự động bắt request**: Đã được gắn vào `apiClient.ts` qua `attachRequestsInspector(apiClient)`. Toàn bộ REST API, status 2xx/4xx/5xx, duration ms đều hiển thị trực quan.
- **Bong bóng nổi di động**: Tự động hít vào mép màn hình trái/phải, hiển thị badge số lượng request mới, kéo thả không giật lag.
- **1-Tap Quick Actions**:
  - 📋 **Copy cURL**: Tạo lệnh `curl -X POST ...` chuẩn chỉnh chỉ với 1 cú chạm để paste ngay vào Terminal / Postman.
  - 🔑 **Copy Bearer Token**: Tự động bóc tách token từ header `Authorization: Bearer <token>`.
  - 📄 **Copy JSON Payload/Response**: Đã format sẵn thụt lề đẹp đẽ, gửi thẳng cho Backend dev đối soát.
- **Bộ lọc thông minh**: Tìm kiếm theo URL, lọc theo Method (`GET`, `POST`, `PUT`, `DELETE`...) hoặc Status code (`2xx`, `4xx`, `5xx`).

### 📊 4. Draggable Real-time DevHUD (UI/JS FPS, Jank & TTFD/TTI Telemetry)

Nằm tại `src/components/portals/FpsHUD.tsx` và `src/utils/perfMonitor.ts`, được nhúng sẵn tại root `AppProvider`.

- **Cơ chế đo thực tế, không số ảo**:
  - **UI Thread FPS (60/120Hz auto-calibrated)**: Tính trực tiếp bằng Reanimated `useFrameCallback` đo delta timestamp giữa các frame native.
  - **JS Thread FPS**: Đo tần số vòng lặp JS `requestAnimationFrame` đổ thẳng vào Reanimated SharedValue (tự dọn dẹp khi unmount).
  - **Jank / Dropped Frames**: Đếm số frame vượt ngưỡng `>20ms` trong cửa sổ gần nhất.
  - **Navigation & Startup Telemetry**: Đo **JS Boot** (từ `index.js` đến lúc app sẵn sàng), **TTFD** (Time To First Draw — double `rAF` sau khi màn mount) và **TTI** (Time To Interactive — hoàn tất `transitionEnd`), lưu lịch sử 20 lần chuyển màn gần nhất.
- **Zero Re-render**: Toàn bộ giá trị FPS được cập nhật trực tiếp qua `AnimatedTextInput` và Reanimated SharedValues. Component cha và các màn hình bên dưới **không hề bị re-render** khi số FPS nhảy liên tục!
- **Kéo thả tự do**: Dùng `react-native-gesture-handler`, tap để mở rộng xem chi tiết `TTFD / TTI / Boot / Jank` và **Copy tên màn hình 1 chạm**.

### 🛡️ 5. Zero-Dependency Error Boundary & Crash Recovery Screen

Nằm tại `src/libs/error-boundary/`.

- **Vấn đề thực tế**: Trong React Native, một lỗi JS bất ngờ (ví dụ: `Cannot read properties of undefined`) sẽ làm sập app ngay lập tức (Crash to Home), khách hàng không hiểu chuyện gì xảy ra.
- **Giải pháp**: Bọc toàn bộ ứng dụng bằng `AppErrorBoundary`. Khi phát sinh exception:
  - Tự động bắt lỗi ở lifecycle `componentDidCatch` và tự động đẩy sang `observability.captureError` (ghi vào Flight Recorder + Firebase Crashlytics).
  - Hiển thị màn hình phục hồi **Crash Recovery Screen** cực kỳ chỉn chu.
  - Cung cấp nút **Copy Crash Log** (kèm full component stack) để gửi cho đội ngũ dev.
  - Cung cấp nút **Thử lại** hoặc **Khởi động lại ứng dụng** an toàn.
  - **Hoàn toàn độc lập**, không phụ thuộc vào thư viện bên thứ 3 nào.

### 🔑 6. Universal Permission Rationale Modal & Hook

Nằm tại `src/libs/permissions/`.

- **UX chuẩn Apple / Google**: Tuyệt đối không gọi thẳng native permission popup mà không báo trước cho người dùng.
- **API `showPermissionRationale` & `DEFAULT_RATIONALE_CONFIGS`**:

  ```tsx
  import { showPermissionRationale, DEFAULT_RATIONALE_CONFIGS } from '@/libs/permissions';

  // Hiện modal giải thích trước khi xin quyền
  showPermissionRationale(
    DEFAULT_RATIONALE_CONFIGS.camera,
    async () => {
      // Gọi lệnh request permission native
    },
    () => {
      // Người dùng chưa đồng ý
    },
  );
  ```

- **Hỗ trợ Settings Redirection**: Nếu người dùng đã chọn "Don't ask again" (Android) hoặc từ chối vĩnh viễn (iOS), modal tự động hiển thị nút **Mở Cài đặt** (`Linking.openSettings()`).

### 🎨 7. Theme System 3 Trạng thái (Light / Dark / System — MMKV Persisted)

Hệ thống theme token được quản lý bởi Zustand + lưu bền vững 0ms bằng MMKV tại `src/store/useThemeStore.ts`:

```tsx
import { useThemeStore } from '@/store/useThemeStore';

const mode = useThemeStore(state => state.mode); // 'light' | 'dark' (đã resolve thực tế)
const themePreference = useThemeStore(state => state.themePreference); // 'light' | 'dark' | 'system'
const setThemePreference = useThemeStore(state => state.setThemePreference);

setThemePreference('light');  // Cố định Light
setThemePreference('dark');   // Cố định Dark
setThemePreference('system'); // Tự động theo hệ thống máy (Appearance)
```

Mọi component sử dụng hook `useStyles(createStyles)` sẽ tự động đổi màu mượt mà ngay khi theme thay đổi.

### 🏢 8. Bộ Lõi Kiến Trúc Super App (Storage, Design System, API, Analytics & Gates)

1. **Bảo mật 2 tầng Storage (`src/storage/mmkv.ts`):**
   - `publicStorage` / `mmkvStorage`: lưu theme, ngôn ngữ, feature flags, cache công khai.
   - `secureStorage` / `secureMmkvStorage` (**mã hóa AES riêng biệt**): dùng cho `useAuthStore` (accessToken, refreshToken, user). Khi chạy Production có thể truyền khóa từ Keychain/Keystore lúc bootstrap qua `configureSecureStorageKey(masterKey)`.
2. **Design System Core (`src/theme/Tokens.ts` & `src/components/ui/`):**
   - Dùng `Spacing`, `Radius`, `Typography`, `Shadows` cùng bộ component `<AppText variant="h2" color="secondary" />`, `<AppHeader title="..." />`, `<EmptyState ... />` để đồng bộ giao diện toàn Super App.
3. **API Client & 401 Refresh Token Queue (`src/api/apiClient.ts`):**
   - Tự động đính `Authorization: Bearer <token>`, gom hàng đợi các request 401 đồng thời để chỉ refresh token 1 lần rồi tự retry. Dự án tùy biến endpoint refresh qua `setRefreshTokenHandler(...)`.
4. **Observability, Feature Flags & App Gates:**
   - **Analytics & Crash Reporting:** Gắn provider thực tế (Firebase Analytics, Mixpanel, Sentry, Crashlytics) chỉ 1 lần lúc khởi động qua `setAnalyticsProvider(...)` (`src/utils/analytics.ts`) và `setErrorReporter(...)` (`src/utils/logger.ts`). `AppNavigation` tự động `trackScreen` mỗi khi chuyển trang và `ErrorBoundary` tự gửi lỗi về `logger.error`.
   - **Feature Flags & Global Overlays (`src/store/useFeatureFlagStore.ts`):**
     ```tsx
     const isNewCheckout = useFeatureFlag('new_checkout', false);
     useFeatureFlagStore.getState().setOffline(true); // Hiện OfflineBanner toàn cục
     useFeatureFlagStore.getState().setForceUpdate(true, { storeUrl: 'https://...' }); // Chặn AppGateOverlay
     ```
5. **Feature-Sliced Reference Module (`src/features/auth/`):**
   - Xem `src/features/auth/` làm chuẩn mẫu cho mọi domain mới (Wallet, Payments, Booking...), hoặc sinh tự động bằng `yarn gen:feature <Domain>`.

---

## 📋 Các lệnh hữu ích

### 🏃 Chạy & Phát triển

| Lệnh                      | Mô tả                                                                   |
| ------------------------- | ----------------------------------------------------------------------- |
| `yarn start`              | Khởi động Metro bundler (tự reset cache)                                |
| `yarn ios`                | Chạy iOS Simulator (Môi trường Dev)                                     |
| `yarn ios:staging`        | Chạy iOS Simulator (Môi trường Staging)                                 |
| `yarn ios-live`           | Chạy iOS (Môi trường Production)                                        |
| `yarn android`            | Chạy Android Emulator/Device (`devDebug`, suffix `.dev`, reverse `8081`) |
| `yarn android:staging`    | Chạy Android (`stagingDebug`, suffix `.staging`, reverse `8081`)        |
| `yarn android-live`       | Chạy Android (`prodDebug`)                                              |
| `yarn pod`                | Cài nhanh CocoaPods cho iOS (`cd ios && bundle exec pod install`)       |
| `yarn gen:screen <Name>`  | 🛠️ **Sinh nhanh 1 Screen + Styles + Navigation + Types + i18n**        |
| `yarn gen:feature <Name>` | 🏢 **Sinh trọn bộ Feature-Sliced Module (`api/`, `screens/`, `index.ts`)** |

### 📦 Đóng gói, Đổi Môi Trường & Release

| Lệnh                                | Mô tả                                                                |
| ----------------------------------- | -------------------------------------------------------------------- |
| `yarn switch-dev`                   | Chuyển `src/env/index.tsx` & Firebase config sang **Development**    |
| `yarn switch-staging`               | Chuyển `src/env/index.tsx` & Firebase config sang **Staging**        |
| `yarn switch-live`                  | Chuyển `src/env/index.tsx` & Firebase config sang **Production**     |
| `yarn version:bump <ver> <build>`   | 🔖 Đồng bộ Version & Build Number cho Android, iOS, `package.json`, Env |
| `yarn android-build-APK`            | Build file APK `ProdRelease` (incremental, tự đặt tên theo ngày)   |
| `yarn android-build-APK:dev`        | Chuyển Dev (`IS_DEV = true`) & build APK Release có sẵn Dev Tools    |
| `yarn android-build-AAB`            | Build file AAB `ProdRelease` để tải lên Google Play Console          |
| `yarn open-folder-apk` / `...-aab`  | Mở nhanh thư mục chứa file APK / AAB đã build                        |
| `yarn export-all`                   | Export production JS bundle cho cả Android và iOS                    |

### 🧹 Dọn dẹp & Sửa lỗi Native

| Lệnh                 | Mô tả                                                                        |
| -------------------- | ---------------------------------------------------------------------------- |
| `yarn clean:android` | Dọn dẹp Gradle build cache Android                                           |
| `yarn clean:ios`     | Dọn sạch an toàn `ios/build` & `ios/Pods` rồi chạy lại `pod install`         |
| `yarn clean:hard`    | Nuclear reset toàn bộ (DerivedData, CocoaPods cache, `node_modules`, reinstall) |
| `yarn port`          | Map cổng Metro `adb reverse tcp:8081 tcp:8081` cho thiết bị Android thật     |

### 🔧 Chất lượng mã nguồn & Khởi tạo Dự án (Template CLI)

| Lệnh                         | Mô tả                                                                            |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `yarn verify`                | ✅ Chạy trọn bộ 3 cổng chất lượng: `typecheck` + `lint:check` + `test`           |
| `yarn compliance`            | 🛡️ Tự clone `app-store-compliance` (nếu thiếu) & quét rủi ro App Store / Google Play |
| `yarn compliance:update`     | 🔄 Cập nhật rule pack mới nhất từ `app-store-compliance` & quét lại              |
| `yarn compliance:deadlines`  | 📅 Kiểm tra các mốc pháp lý App Store / Google Play sắp đến hạn                  |
| `yarn compliance:readiness`  | 📋 Tạo `.app-review-readiness.json` lưu checklist thủ công trước khi submit      |
| `yarn compliance:install-ai` | 🤖 Cài Compliance hook + skill vào toàn bộ AI tools (Claude, Codex, Cursor, Gemini...) |
| `yarn init:project`          | 🚀 Đổi tên App, Bundle ID, Application ID & URL Scheme khi khởi tạo dự án mới    |
| `yarn setup:firebase`        | 🔥 Tự tạo Firebase Project, đăng ký 6 Apps (Dev/Stg/Prod), tải configs & deploy Remote Config |
| `yarn modules:list`          | 📦 Xem danh sách các feature modules tùy chọn đang bật trong repo                |
| `yarn modules:prune`         | ✂️ Gỡ sạch các module nặng không dùng (code, route, dependency, permission, i18n) |
| `yarn typecheck`             | Kiểm tra toàn bộ kiểu dữ liệu TypeScript (`tsc --noEmit`)                        |
| `yarn test`                  | Chạy bộ Unit Test Jest (đã mock sẵn toàn bộ native modules)                      |
| `yarn lint` / `lint:fix`     | Kiểm tra / tự động sửa lỗi ESLint                                                |
| `yarn lint:check`            | Kiểm tra nghiêm ngặt 0 warning (dùng cho CI/CD)                                  |

---

## 🧰 Tech Stack chi tiết

| Công nghệ                | Phiên bản   | Vai trò & Giá trị                                                                                  |
| ------------------------ | ----------- | -------------------------------------------------------------------------------------------------- |
| **React Native**         | 0.88.1      | Framework di động thế hệ mới (New Architecture, Shared Animation Backend, W3C EventTarget, iOS `SceneDelegate`) |
| **React**                | 19.3.0      | Thư viện UI nền tảng                                                                                            |
| **Expo Modules SDK**     | 58.x        | Lớp native chuẩn cho Bare RN (`expo-image`, `expo-image-picker`, `expo-localization`, `expo-clipboard`, `expo-file-system`, `expo-local-authentication`, `expo-haptics`, `expo-application`, `expo-constants`, `expo-keep-awake`, `expo-blur`, `expo-linear-gradient`, `expo-notifications`, `expo-media-library`, `expo-camera`) |
| **TypeScript**           | 5.9+        | Strict mode, bảo đảm an toàn kiểu dữ liệu                                                                       |
| **Reanimated**           | 4.8.0       | Thư viện diễn hoạt hiệu năng cao chạy trên UI Thread (cùng `react-native-worklets` 0.14.1)                      |
| **FlashList (@shopify)** | 2.3.x       | Danh sách tái sử dụng cell cực nhanh, đạt chuẩn 120 FPS                                                         |
| **Zustand**              | 5.x         | Quản trị state nhẹ, nhanh, gọi trực tiếp được cả bên ngoài React tree                                           |
| **React Navigation**     | 8.x (alpha) | Điều hướng toàn diện với Static API mới nhất                                                                    |
| **Gesture Handler**      | 3.5.x       | Bắt cử chỉ vuốt, kéo, zoom mượt mà ở tầng native                                                                |
| **Expo Camera & Picker** | 58.0.x      | Module Camera (`expo-camera`) chụp/quay/quét QR & chọn ảnh Photo Picker (`expo-image-picker`, không cần `READ_MEDIA_IMAGES`) |
| **RN Video (Nitro v7)**  | 7.0.x       | Trình phát video Nitro Modules hiệu năng cao qua component dùng chung `AppVideoPlayer` (`VideoScreen` & `ComponentGallery`) |
| **WebView Browser**      | 14.0.x      | Trình duyệt nội bộ (`react-native-webview`) kèm thanh % `AppProgressBar` (0 re-render) & Back/Forward/Reload |
| **Interactive Map**      | Leaflet 1.9 | Bản đồ 100% Free không API key (OSM/Esri tiles, Photon/Nominatim/Open-Meteo search, OSRM routing, Haversine & GPS) |
| **Core UI Kit & Atoms**  | Reanimated 4| `AppBottomSheet` 120 FPS đa snap points + bộ Atom (`AppSwitch`, `AppCheckbox`, `AppTag`, `AppAvatar`) + `useDevOverlayStore` |
| **MMKV**                 | 4.3.x       | Lưu trữ key-value Nitro JSI siêu tốc, nhanh gấp 30 lần AsyncStorage                                             |
| **Firebase Crashlytics** | 27.2.x      | Báo cáo Native + JS Crash miễn phí 100%, custom keys & logs (tự tắt ở Debug để giữ sạch Dashboard)              |
| **Firebase Analytics**   | 27.2.x      | Tự động track `screen_view`, sự kiện hành vi và đồng bộ User ID với Modular API                                 |
| **Firebase Remote Config**| 27.2.x     | Điều khiển Bảo trì & Ép cập nhật Semver real-time (`onConfigUpdate`) bằng 2 JSON key                            |
| **Firebase Messaging**   | 27.2.x      | Push notifications đa nền tảng với Modular API                                                                  |
| **Expo Notifications**   | 58.1.x      | Hiển thị thông báo nội bộ (Local notifications) cho FCM foreground, thay thế Notifee                            |
| **Expo Image**           | 58.0.x      | Render & cache ảnh native (SDWebImage iOS / Glide Android), hỗ trợ `recyclingKey` chống nháy trên FlashList     |
| **Keyboard Controller**  | 1.25.x      | Đồng bộ bàn phím native giữa iOS và Android                                                                     |
| **React Native SVG**     | 15.16.x     | Hệ thống vector icon nội bộ, loại bỏ hoàn toàn lỗi font vỡ icon                                                 |
| **Observability & Flight Recorder** | Local | Hộp đen MMKV offline 100 sự kiện, PII Scrubber, màn hình Timeline cho Tester & Sentry Adapter (`src/libs/observability/`) |
| **Requests Inspector**   | Local       | Thư viện in-app HTTP/HTTPS network debugger (`src/libs/requests-inspector/`)                                    |
| **Error Boundary**       | Local       | Hệ thống bắt crash JS và màn hình phục hồi cứu hộ (`src/libs/error-boundary/`)                                  |
| **FPS & Telemetry HUD**  | Local       | Widget đo UI/JS FPS, Jank (>20ms), JS Boot và TTFD/TTI chuyển màn (`src/components/portals/FpsHUD.tsx`)        |
| **Permission Modal**     | Local       | Modal xin quyền hệ thống thân thiện kèm điều hướng Settings (`src/libs/permissions/`)                           |
| **AI Agent Skills**      | Built-in    | Bộ 3 skill `.agents/skills/{rn-best-performance-dev,firebase-bootstrap,app-store-compliance}` cho AI assistant |

---

## 💝 Lời nhắn từ tác giả

Tôi là **Tuấn** — một Mobile Developer đam mê mã nguồn mở và luôn tôn sùng tiêu chuẩn **hiệu năng cao**. Template này không chỉ là tập hợp code mẫu, mà là tinh hoa đúc kết từ hàng chục dự án lớn nhỏ, những đêm thức trắng săn tìm từng frame hình bị drop, và mong muốn giúp cộng đồng dev Việt Nam có một nền móng vững chắc nhất khi bước vào kỷ nguyên **React Native New Architecture**.

Nếu template này giúp bạn tiết kiệm dù chỉ vài ngày setup hay cứu được một dự án thoát khỏi cảnh lag giật, thì đó là niềm hạnh phúc lớn nhất của tôi! 🎉

> _"Code ít, làm nhiều. Setup chuẩn một lần, dùng thong dong cả đời."_  
> — **Tuấn** 🚀

---

## 📄 License

Phát hành dưới giấy phép mã nguồn mở **MIT License**.  
Made with ❤️ and ☕ by **Tuấn** ([@tuan1996v2](https://github.com/tuan1996v2)).

<div align="center">

**⭐ Nếu thấy hữu ích, đừng ngần ngại tặng 1 Star cho repo nhé! ⭐**  
_Mỗi ngôi sao của bạn là động lực để tôi tiếp tục bảo trì và cập nhật các tính năng đỉnh cao!_ 😊

</div>
