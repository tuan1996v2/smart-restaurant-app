# Báo cáo Audit Chất lượng, i18n, Dead Code & Store Compliance

**Ngày thực hiện:** 2026-12-25  
**Commit tham chiếu:** `dc64e3330db730e7abafa9d728dc8435fa51c33d`  
**Phạm vi:** Read-only audit toàn bộ `src/`, `ios/`, `android/`, `package.json` (**0% rủi ro runtime**).

---

## 1. App Store & Google Play Compliance (`yarn compliance`)

> **Rule pack.** `v2.5.7` (118 dated sources verified between `2026-07-13` and `2026-12-04`, newest 21 days ago; 2 sources > 60 days old).  
> **Verdict tự động:** `CLEAR` (`critical=0, high=1, medium=2`) — nhưng **cần bổ sung thủ công 3 điểm native bên dưới trước khi submit thật**.

### 1.1. Findings từ `yarn compliance`
| Mức độ | Mã rule | Vị trí / Nội dung | Hướng xử lý |
| :--- | :--- | :--- | :--- |
| **HIGH** | `GOOGLE-DATASAFETY-MISMATCH` | `android/app/build.gradle:3` — có Firebase Analytics / Crashlytics / FCM | Khai báo đầy đủ **Data Safety** trên Play Console khớp hành vi SDK thực tế (Device ID, Crash logs, Diagnostics, App interactions). |
| **MEDIUM** | `APPLE-2.3-AGE-RATING-2026` | App Store Connect | Hoàn thành bảng câu hỏi Age Rating 2026 (13+, 16+, 18+). |
| **MEDIUM** | `GOOGLE-12-TESTER-RULE` | Google Play Console | Tài khoản cá nhân mới cần 12 tester trong 14 ngày liên tục trước production. |

### 1.2. Findings thực tế phát hiện thêm khi đọc file native (Manual Deep Audit)
| Mức độ | File | Phát hiện | Đề xuất sửa khi chuẩn bị release |
| :--- | :--- | :--- | :--- |
| **HIGH** | [PrivacyInfo.xcprivacy](file:///Users/tuanos/work/smart-restaurant-app/ios/template/PrivacyInfo.xcprivacy) | `<key>NSPrivacyCollectedDataTypes</key><array/>` đang **trống**, dù repo cài `@react-native-firebase/{analytics,crashlytics,messaging}`. | Bổ sung khai báo các loại dữ liệu Firebase thu thập (Crash Data, Performance Data, Product Interaction, Device ID) khớp Apple Privacy Nutrition Labels. |
| **HIGH** | [Info.plist](file:///Users/tuanos/work/smart-restaurant-app/ios/template/Info.plist) | Còn 5 mô tả quyền thừa từ template gốc không dùng trong app: `NSCameraUsageDescription`, `NSLocationWhenInUseUsageDescription`, `NSMicrophoneUsageDescription`, `NSPhotoLibraryUsageDescription`, `NSPhotoLibraryAddUsageDescription`. | Giữ lại `NSFaceIDUsageDescription`; rà và gỡ các quyền không dùng để tránh Apple Guideline 5.1.1 rejection. |
| **MEDIUM** | [AndroidManifest.xml](file:///Users/tuanos/work/smart-restaurant-app/android/app/src/main/AndroidManifest.xml) | Còn quyền `CAMERA`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE` từ template gốc. | Gỡ quyền không dùng nếu app không quét QR bằng camera hay đọc/ghi thư viện ảnh. |

### 1.3. Checklist thủ công trước ngày submit (Scanner không tự chứng minh được)
- Backend production live suốt thời gian review.
- Tài khoản demo không vướng 2FA + có sẵn dữ liệu mẫu (bàn, món, đơn mở) trong Review Notes.
- Xác nhận cơ chế **Account Deletion** (Apple 5.1.1(v)) nếu mở đăng ký tài khoản nhân viên công khai (`RegisterScreen`).
- Screenshot đúng giao diện thật cho cả iPad & iPhone.
- Copy `templates/app-review-readiness.json` từ `app-store-compliance` để lưu bằng chứng từng mục.

---

## 2. Audit Đa ngôn ngữ (i18n: `vi.json` ↔ `en.json`)

- **Tổng số key:** `vi.json` = **643**, `en.json` = **643**.
- **Lệch key:** `missingInEn = 0`, `missingInVi = 0` (**đồng bộ 100%**).
- **Key có khả năng không còn dùng:** **58 keys** (chủ yếu di sản template media/cache như `settings.clear_video_cache`, `settings.clear_image_cache`, `settings.download_sample`, `settings.offline_asset_title`, `settings.tech_docs`, `common.see_all`...).
- **Chuỗi tiếng Việt hardcode ngoài i18n:** **92 dòng** (loại trừ `i18n/`, `requests-inspector/`, `FpsHUD`, `FlightRecorder`, `logger`). Nhóm ưu tiên nếu muốn quốc tế hóa sạch:
  1. `src/features/admin/screens/RevenueReportScreen.tsx:28-30` (`CASH`, `BANK_TRANSFER`, `CARD`).
  2. `src/components/portals/AppGateOverlay.tsx:177,195,205` (nút bảo trì / cập nhật).
  3. `src/components/portals/ButtonSwitchTheme.tsx:29-35` (toast đổi giao diện).
  4. `src/components/ui/appImage/AppImage.tsx:130` (`'Ảnh bị lỗi'`), `AppInputSearch.tsx:44` (`'Tìm kiếm...'`).
  5. `src/api/apiClient.ts:42,48,65` (thông báo lỗi mạng fallback).
  6. `src/libs/error-boundary/FallbackComponent.tsx` & `src/libs/permissions/permissionManager.ts`.
  7. `src/navigation/AppNavigation.tsx:47-103` (`options.title`, đang `headerShown: false`).

---

## 3. Audit SVG Icon & File có thể thừa (Template Leftovers)

### 3.1. SVG Icon (`src/assets/icon/`)
- **12 icon chuẩn đã bọc `SvgStrokeIcon`** (`spreadAfterFill: false`): `IconAlert`, `IconArrowLeft`, `IconChevronRight`, `IconClose`, `IconLock`, `IconPlus`, `IconReceipt`, `IconSearch`, `IconSettings`, `IconTablet`, `IconTransfer`.
- **16 icon còn `spreadAfterFill: true` (chưa bọc `SvgStrokeIcon`):**
  - **Đang dùng thật (ưu tiên sửa trước nếu đụng tới):** `IconEyeOutline`, `IconEyeOffOutline` (dùng trong `AppTextInput.tsx`), `IconLoading` (1 chỗ).
  - **Chưa được import ở đâu (`usedIn: 0`):** `IconArrowUp`, `IconBookmark`, `IconCamera`, `IconComment`, `IconHeart`, `IconLanguage`, `IconModal`, `IconMore`, `IconNetwork`, `IconNotification`, `IconRegister`, `IconShare`, `IconSocial`, `IconVerified`.
- `IconTheme`: không dùng `SvgStrokeIcon` nhưng `spreadAfterFill: false` (đang dùng ở 2 nơi).

### 3.2. File candidate không thấy import trực tiếp (`candidateOrphans`)
- `src/components/ui/fullOverlay/FullOverlay.tsx`
- `src/components/ui/superBanner/SuperBanner.tsx`
- `src/components/ui/toast/ChatToastContainer.tsx`
- `src/utils/validators.ts`

> **Lưu ý:** Cần xác nhận thủ công trước khi xóa (một số component giữ lại có chủ đích làm Core UI Kit dùng chung cho tính năng tương lai).
