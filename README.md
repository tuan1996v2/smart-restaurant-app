# 🍽️ Smart Restaurant App

> Hệ thống **Đặt món tại bàn (iPad Kiosk)** & **Vận hành nhà hàng (Mobile POS)** hiệu năng cao — xây dựng trên React Native 0.88.1 (New Architecture: Fabric Renderer, Nitro Modules, Expo SDK 58), FlashList 2.x, Reanimated 4 và Zustand 5 + MMKV v4, kết nối trực tiếp tới Spring Boot Backend (`/Users/tuanos/work/java-backend-lab`).

<p align="center">
  <img src="https://img.shields.io/badge/React%20Native-0.88.1%20(New%20Arch)-61DAFB?style=for-the-badge&logo=react" alt="React Native 0.88.1" />
  <img src="https://img.shields.io/badge/Expo%20SDK-58.x-000020?style=for-the-badge&logo=expo" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/Spring%20Boot-REST%20API%20%2B%20JWT-6DB33F?style=for-the-badge&logo=springboot" alt="Spring Boot API" />
  <img src="https://img.shields.io/badge/Lists-FlashList%202.x-00D924?style=for-the-badge&logo=shopify" alt="FlashList 2" />
  <img src="https://img.shields.io/badge/State-Zustand%205%20%2B%20MMKV%204-orange?style=for-the-badge" alt="Zustand 5 + MMKV 4" />
  <img src="https://img.shields.io/badge/TypeScript-Strict%20Mode-3178C6?style=for-the-badge&logo=typescript" alt="TypeScript Strict" />
</p>

---

## 🎯 Kiến trúc nghiệp vụ & Phân quyền

Ứng dụng phục vụ song song 2 mô hình sử dụng trên cùng một codebase (tối ưu giao diện riêng cho **iPad xoay ngang/dọc** và **iPhone**):

![Luồng nghiệp vụ Smart Restaurant App](docs/diagrams/smart-restaurant-flows.svg)
_Sơ đồ tổng quan hai luồng song song: Khách tại bàn (`X-Device-Token` trên iPad Kiosk) và Nhân viên/Bếp/Thu ngân/Quản trị (`JWT Bearer` + đồng bộ Realtime SSE)._

### 🏗️ Sơ đồ kiến trúc hệ thống & Luồng Realtime SSE (Interactive HTML)

| Kiến trúc tổng thể hệ thống | Chuỗi xử lý Order → SSE → KDS → VietQR |
| :---: | :---: |
| ![Kiến trúc Smart Restaurant App](docs/diagrams/smart-restaurant-architecture.svg) | ![Luồng Order và Realtime SSE](docs/diagrams/order-realtime-sequence.svg) |
| [Mở bản tương tác HTML (zoom, dark/light, nguồn code)](docs/architecture/smart-restaurant-architecture.html) | [Mở bản tương tác HTML (zoom, dark/light, nguồn code)](docs/architecture/order-realtime-sequence.html) |

> **Báo cáo Audit chi tiết (Store Compliance, i18n, Dead Code, SVG Icons):** xem [docs/audits/2026-12-25-quality-compliance-audit.md](docs/audits/2026-12-25-quality-compliance-audit.md).

### 1. Luồng Khách tại bàn — iPad Kiosk 1-1 (Không cần đăng nhập tài khoản)
- **Gắn iPad 1-1 theo bàn (`DeviceBindScreen`):** Nhân viên dùng mã bàn rút gọn (`101`, `201`, `S01`, `V01`) + **mã nhân viên 6 số (`staffCode`)** để kích hoạt (`POST /api/tables/bind-device`). Hỗ trợ Quản lý/Chủ xác nhận thay thế (`force: true`) khi bàn đã gắn máy khác (`409 Conflict`).
- **Xác thực `X-Device-Token` & tự đẩy khi bị thu hồi:** Mọi request từ iPad tại bàn tự động đính header `X-Device-Token`; khi Quản lý thu hồi thiết bị hoặc token không hợp lệ (`401`), app tự xóa `deviceToken` + bàn cũ và điều hướng về `DeviceBindScreen`.
- **Trang chủ Kiosk (`HomeScreen`):** Poster bàn cỡ chữ lớn kiểu kính mờ (giúp nhân viên dễ phân biệt máy khi gom sạc) + danh sách món đang phục vụ theo thời gian thực (`ORD-...`).
- **Thực đơn (`MenuScreen`):** Thẻ món ảnh nền kính mờ glassmorphism (3 cột trên iPad ngang), lọc danh mục, tìm kiếm nhanh, phân trang Load More và cột **Giỏ hàng** bên phải (`MenuCartSidebar`) / thanh chốt món dưới đáy trên điện thoại (`MenuPhoneFooterBar`).
- **Chi tiết đơn & Gọi thanh toán (`OrderDetailScreen`):** Tìm món đã gọi, lọc `Tất cả / Chưa lên / Đã lên`, gọi thêm món hoặc bấm **Gọi thanh toán** (`POST /api/orders/{id}/request-payment`).

### 2. Luồng Nhân viên nội bộ & Quản trị (JWT Bearer + Face ID / Vân tay)
- **Tài khoản & Bảo mật (`auth/`):** Đăng nhập (`POST /api/auth/login`) có nút test nhanh theo vai trò & lưu sinh trắc học vào MMKV mã hóa AES, đăng ký tài khoản có OTP 6 số (`POST /api/auth/register`), xem/cập nhật hồ sơ & mã NV 6 số (`GET/PUT /api/users/me`), đổi mật khẩu (`PATCH /api/users/me/password`).
- **Phục vụ (`TableSelectionScreen`, `TableDetailScreen`):** Lọc bàn theo tầng/khu vực (`GET /api/floors`) & trạng thái (`Trống`, `Đang có khách`, `Gọi tính tiền`, `Đã đặt trước`, `Đang khóa`); đổi trạng thái bàn, gọi thêm món cho bàn, **chuyển bàn** (`POST /api/tables/{fromTableId}/transfer`), thêm/sửa/xóa/khóa bàn (`ADMIN`, `MANAGER`).
- **Bếp (`KitchenScreen`):** 3 chế độ **Gom theo món** (`BATCHES` — gom nhiều bàn cùng món để chế biến/bưng hàng loạt), **Theo thời gian** (`QUEUE`), và **Theo bàn/đơn** (`ORDERS`); tự sắp xếp ưu tiên món cần thao tác (`PENDING → COOKING → READY → SERVED`).
- **Thu ngân (`CashierScreen`):** Thanh toán đơn mở (`POST /api/payments/checkout` — Tiền mặt, Chuyển khoản VietQR có preview động theo VAT/giảm giá, Thẻ), hủy đơn có kiểm soát `409` và tra cứu lịch sử giao dịch (`GET /api/payments/search`).
- **Kho nguyên liệu (`InventoryScreen`):** Xem toàn bộ nguyên liệu, cảnh báo sắp hết hàng (`GET /api/inventory/low-stock`), điều chỉnh nhập/xuất kho (`POST /api/inventory/{id}/adjust`) và CRUD nguyên liệu.
- **Realtime SSE (`features/realtime/`):** `RealtimeBridge` mở luồng `/api/realtime/subscribe` theo role (`KITCHEN`, `CASHIER`, `ALL`), tự xoay buffer `256 KB`, watchdog `60s`, ngắt khi xuống `background`, và `useRealtimeReload` gộp reload `250ms`.
- **Quản trị (`ADMIN`, `MANAGER`):** Báo cáo doanh thu & biểu đồ theo ngày + Top 10 món bán chạy (`RevenueReportScreen`), Quản lý thực đơn & danh mục (`MenuManagementScreen`), Quản lý nhân viên + phân quyền + cấp lại mã NV 6 số (`StaffManagementScreen`), Quản lý tầng/khu vực (`FloorManagementScreen`), Thu hồi iPad bàn & Nhật ký gắn/gỡ iPad (`DeviceLogsScreen`).

---

## 📸 Toàn bộ màn hình thực tế (iPad Pro 11-inch & iPhone 18 Pro)

### 1️⃣ Giao diện Khách tại bàn — iPad Pro 11-inch (Landscape)

| 🏠 Trang chủ iPad Kiosk (`HomeScreen`) | 🍜 Thực đơn kính mờ (`MenuScreen`) |
| :---: | :---: |
| <img src="docs/screenshots/01_ipad_home_kiosk.webp" width="440" alt="iPad Home Kiosk" /> | <img src="docs/screenshots/02_ipad_menu.webp" width="440" alt="iPad Menu" /> |
| _Poster mã bàn `101` cỡ lớn phân biệt iPad từ xa, badge `Gọi tính tiền`, danh sách món đang phục vụ + tổng tiền thời gian thực._ | _Lưới thực đơn 3 cột ảnh nền glassmorphism, chip lọc danh mục, banner bàn đang gắn và cột Giỏ hàng cố định bên phải._ |

| 🧾 Chi tiết đơn hàng (`OrderDetailScreen`) | 📱 Gắn iPad vào bàn 1-1 (`DeviceBindScreen`) |
| :---: | :---: |
| <img src="docs/screenshots/03_ipad_order_detail.webp" width="440" alt="iPad Order Detail" /> | <img src="docs/screenshots/04_ipad_device_bind.webp" width="440" alt="iPad Device Bind" /> |
| _Danh sách món 2 cột có ảnh, ghi chú từng món, tìm nhanh + lọc `Tất cả / Chưa lên / Đã lên`, banner trạng thái thanh toán & nút Gọi thêm món._ | _Nhập mã bàn 3 ký tự (`101`, `V01`...) + mã nhân viên 6 số để gắn cố định thiết bị (`deviceId`, `deviceName`) và nhận `X-Device-Token`._ |

---

### 2️⃣ Vận hành Phục vụ, Bếp & Thu ngân — iPhone 18 Pro

| 🏠 Bảng điều khiển Nhân viên (`HomeScreen`) | 🪑 Danh sách bàn & Phục vụ (`TableSelectionScreen`) |
| :---: | :---: |
| <img src="docs/screenshots/05_iphone_home_staff.webp" width="270" alt="iPhone Home Staff" /> | <img src="docs/screenshots/06_iphone_table_list.webp" width="270" alt="iPhone Table List" /> |
| _Hiển thị tên nhân viên, role (`ADMIN`), chip `Mã NV: 100000`, và lưới lối tắt điều hành theo quyền._ | _Card bàn 2 cột chiều cao đồng đều, thay thế badge `Đang có khách` bằng `Gọi tính tiền` (đỏ), dòng iPad đang gắn và lọc theo tầng/trạng thái._ |

| 📋 Chi tiết bàn ăn (`TableDetailScreen`) | 👨‍🍳 Màn hình Bếp (`KitchenScreen`) | 💳 Thu ngân (`CashierScreen`) |
| :---: | :---: | :---: |
| <img src="docs/screenshots/07_iphone_table_detail.webp" width="250" alt="iPhone Table Detail" /> | <img src="docs/screenshots/08_iphone_kitchen.webp" width="250" alt="iPhone Kitchen" /> | <img src="docs/screenshots/10_iphone_cashier.webp" width="250" alt="iPhone Cashier" /> |
| _Gọi thêm món, Chuyển bàn, Thanh toán, đổi trạng thái bàn, thông tin iPad đang gắn và danh sách món theo tiến độ._ | _3 tab `Gom theo món / Theo thời gian / Theo bàn`, đếm thời gian chờ, nút nấu/bưng gộp cả lô hoặc từng bàn._ | _Tab `Chờ thanh toán` (badge `Gọi tính tiền` nổi bật) & `Lịch sử thanh toán`, mở BottomSheet tính VAT/giảm giá._ |

---

### 3️⃣ Quản trị Nhà hàng, Nhân sự & Truy vết thiết bị — iPhone 18 Pro

| 📊 Báo cáo doanh thu (`RevenueReportScreen`) | 👥 Quản lý nhân viên (`StaffManagementScreen`) | 🏢 Quản lý Tầng / Khu vực (`FloorManagementScreen`) |
| :---: | :---: | :---: |
| <img src="docs/screenshots/12_iphone_revenue_report.webp" width="250" alt="Revenue Report" /> | <img src="docs/screenshots/14_iphone_staff.webp" width="250" alt="Staff Management" /> | <img src="docs/screenshots/16_iphone_floors.webp" width="250" alt="Floor Management" /> |
| _Tổng doanh thu, tổng số đơn và tỷ trọng từng phương thức (`Tiền mặt`, `Chuyển khoản QR`, `Thẻ`)._ | _Tìm kiếm, lọc role, tạo mới, đổi quyền, sửa hồ sơ, cấp lại mã NV 6 số và xóa mềm tài khoản._ | _CRUD tầng/khu vực, thứ tự hiển thị và thống kê số lượng bàn trên mỗi tầng._ |

| 👤 Hồ sơ cá nhân (`ProfileScreen`) | 📜 Lịch sử gắn/gỡ iPad (`DeviceLogsScreen`) |
| :---: | :---: |
| <img src="docs/screenshots/17_iphone_profile.webp" width="270" alt="Profile Screen" /> | <img src="docs/screenshots/18_iphone_device_logs.webp" width="270" alt="Device Logs" /> |
| _Xem & sao chép `Mã nhân viên (6 số)`, cập nhật họ tên/SĐT, đổi mật khẩu và đăng xuất._ | _Truy vết `Gắn thiết bị mới`, `Thay thế thiết bị đang gắn`, `Thu hồi` kèm tên & mã NV thực hiện._ |

---

### 4️⃣ Xác thực, Cài đặt & DevTools chẩn đoán

| 🔐 Đăng nhập nhân viên (`LoginScreen`) | 📝 Đăng ký nhân viên OTP (`RegisterScreen`) |
| :---: | :---: |
| <img src="docs/screenshots/09_ipad_login.webp" width="440" alt="Login Screen" /> | <img src="docs/screenshots/13_ipad_register.webp" width="440" alt="Register Screen" /> |
| _Đăng nhập JWT, hỗ trợ Face ID / Vân tay sau khi bật sinh trắc học và chip tài khoản test nhanh (Dev)._ | _Luồng 2 bước tạo tài khoản nhân viên mới mặc định role `STAFF` và nhập mã xác nhận OTP 6 số._ |

| ⚙️ Cài Đặt & Bảo Mật (`SettingsScreen`) | 🛰️ Nhật Ký Hoạt Động & Lỗi (`FlightRecorderScreen`) |
| :---: | :---: |
| <img src="docs/screenshots/11_ipad_settings.webp" width="440" alt="Settings Screen" /> | <img src="docs/screenshots/15_ipad_diagnostics.webp" width="440" alt="Flight Recorder Screen" /> |
| _Đổi Light/Dark/Auto, Tiếng Việt/English, bật/tắt Face ID, xem bàn iPad đang gắn và công tắc DevTools (`FpsHUD`, `RequestsInspector`)._ | _Hộp đen MMKV lưu 100 breadcrumbs gần nhất (API, Navigation, Lỗi, Thao tác) hỗ trợ `Copy gửi Dev` 1 chạm._ |

---

## 📁 Cấu trúc Source Code

```text
smart-restaurant-app/
├── .agents/skills/                 # Skill hướng dẫn hiệu năng RN, Firebase & App Store Compliance
├── .vscode/tasks.json              # Task chạy nhanh Metro & build song song iPhone + iPad Simulator
├── docs/
│   ├── architecture/               # Sơ đồ tương tác HTML (Archify) + provenance receipts
│   ├── audits/                     # Báo cáo Audit i18n, Dead Code, SVG Icons & Store Compliance
│   ├── diagrams/                   # Sơ đồ SVG tĩnh hiển thị trên README
│   └── screenshots/                # Bộ 18 ảnh chụp thực tế iPad & iPhone
├── scripts/                        # env switcher, version bump, screen/feature generator, compliance
├── ReactotronConfig.ts             # Cấu hình Reactotron tự hiển thị tên thiết bị + HĐH (iPad #XXXX...)
├── src/
│   ├── api/                        # apiClient.ts (Bearer, 401 Refresh Queue, X-Device-Token), endpoints.ts, types.ts
│   ├── assets/icon/                # Hệ thống SVG Icon (react-native-svg + SvgStrokeIcon)
│   ├── components/
│   │   ├── portals/                # AppProvider, AppGateOverlay, FpsHUD, OfflineBanner, GlobalLoading, Alert/Toast
│   │   └── ui/                     # Design System: AppScreen, AppHeader, AppText, AppButton, AppPress, AppImage, AppBottomSheet, EmptyState...
│   ├── features/
│   │   ├── auth/                   # Login, Register (OTP), Profile (staffCode), ChangePassword, biometrics
│   │   ├── guest/                  # Menu, Cart, OrderDetail (VietQR/cancel), TableSelection, TableDetail, DeviceBind, snapshotEquality
│   │   ├── kitchen/                # KitchenScreen (Batches / Time Queue / Open Orders) + kitchenSorting
│   │   ├── cashier/                # CashierScreen (Checkout VietQR + VAT/Discount + Payment History)
│   │   ├── inventory/              # InventoryScreen (All / Low-stock / Adjust In-Out / CRUD)
│   │   ├── admin/                  # MenuManagement, RevenueReport (Daily Chart + Top 10), StaffManagement, FloorManagement, DeviceLogs
│   │   └── realtime/               # sseClient (256KB rotate + 60s watchdog), realtimeBus, RealtimeBridge, useRealtimeReload (250ms coalesce)
│   ├── libs/                       # error-boundary, observability (Flight Recorder + Crashlytics), permissions, requests-inspector
│   ├── navigation/                 # AppNavigation (React Navigation v8 Static API), linking, NavigationService
│   ├── screens/                    # HomeScreen (Kiosk + Staff panes), SettingsScreen, FlightRecorderScreen, WebViewScreen
│   ├── storage/                    # mmkv.ts (publicStorage & AES-encrypted secureStorage)
│   ├── store/                      # useAuthStore, useThemeStore, useNavigationStore, useDevOverlayStore, useLoadingStore
│   └── theme/                      # Colors, Tokens (ScreenLayout, Glass, Radius, Shadows), Responsive (s, vs, ms, fs), useStyles
```

---

## 🚀 Cài đặt & Chạy dự án

### Yêu cầu môi trường
- **Node.js** `>= 22.11.0`, **Yarn** `1.x`
- **Xcode** (iOS/iPadOS) & **Android Studio** (Android)
- **Spring Boot Backend** (`/Users/tuanos/work/java-backend-lab`) đang chạy tại `http://localhost:8080`

### 1. Cài dependencies & Pods
```bash
yarn install
echo "export NODE_BINARY=$(which node)" > .xcode.env.local
bundle install && yarn pod
```

### 2. Chạy Metro & ứng dụng
```bash
# Tab 1: Khởi động Metro Bundler
yarn start

# Tab 2: Chạy iOS (iPhone hoặc iPad Simulator)
yarn ios

# Chạy song song nhiều simulator trên macOS (hoặc dùng VS Code Task Shift+Cmd+R):
npx react-native run-ios --udid <IPHONE_UDID>
npx react-native run-ios --udid <IPAD_UDID> --no-packager

# Chạy Android Emulator (tự map http://10.0.2.2:8080 & adb reverse)
yarn android
```

### 3. Kiểm tra chất lượng mã nguồn
```bash
yarn verify       # Chạy đầy đủ tsc --noEmit + eslint --max-warnings 0 + jest --watchAll=false (15/15 suites · 61 tests)
yarn compliance   # Kiểm tra tiêu chuẩn trước khi submit App Store / Google Play
```

---

## ⚙️ Tech Stack chính

| Thành phần | Công nghệ / Phiên bản |
| --- | --- |
| **Core** | React Native `0.88.1` (New Architecture), React `19.3.0`, TypeScript Strict |
| **Native Modules** | Expo Modules SDK `58.x` (`expo-image`, `expo-linear-gradient`, `expo-local-authentication`, `expo-haptics`, `expo-clipboard`, `expo-localization`, `expo-notifications`) |
| **UI & Animation** | Reanimated `4.8.0`, Gesture Handler `3.5.x`, FlashList `2.3.x`, React Native SVG `15.16.x` |
| **State & Storage** | Zustand `5.x` + React Native MMKV `4.3.x` (`publicStorage` & AES `secureStorage`) |
| **Networking & Debug** | Axios `1.13.x` (`Bearer` + `X-Device-Token` + 401 Queue), In-App `RequestsInspector`, `FpsHUD`, `FlightRecorder`, `Reactotron` |
| **Firebase** | `@react-native-firebase/{app,analytics,crashlytics,messaging,remote-config}` `27.2.x` |
