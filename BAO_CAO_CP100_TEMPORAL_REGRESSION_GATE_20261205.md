# CP100 — Đưa kiểm thử temporal DEMO vào regression suite

**Ngày:** 05/12/2026  
**Nhánh:** `cp100-temporal-regression-gate`  
**Phạm vi:** thay đổi cấu hình kiểm thử; không sửa logic sản phẩm, dữ liệu, Firebase Rules, Auth, Gemini hoặc giao diện.

## Vấn đề phát hiện

Repository có `tests/cp99-demo-temporal-seed.test.mjs` kiểm tra:
- Ba snapshot DEMO có nhãn synthetic, thuộc UID quản trị và không nằm ở tương lai.
- Temporal analytics chỉ tạo mô tả, không biến dữ liệu synthetic thành bằng chứng thực nghiệm.
- Từ chối UID/timestamp không hợp lệ.
- Bộ seeder chỉ hoạt động trong phiên Admin DEMO, kiểm tra hồ sơ cùng UID trước khi ghi và không tạo bản sao.

Tuy nhiên, file kiểm thử này chưa được gọi trong script `npm test` và chưa có script độc lập. Vì vậy chạy regression tổng thể có thể bỏ sót các contract CP99.

## Thay đổi CP100

- Thêm script `npm run test:cp99:temporal-seed`.
- Nối script này vào `npm test` trước các gate CP98 cuối chuỗi.
- Không thay đổi nội dung test CP99 hoặc bất kỳ logic runtime nào.

## Kiểm thử và giới hạn

- **Source inspection:** xác nhận file test tồn tại và có các assertion nêu trên.
- **Package contract:** xác nhận script độc lập và lệnh `npm test` gọi CP99.
- **Runtime execution:** NOT RUN trong phiên này; cần chạy trên máy dự án với dependencies đã cài.
- **Build / Firebase Emulator / Browser E2E / live API:** NOT RUN.
- **Deploy:** KHÔNG THỰC HIỆN.

## Lệnh xác minh trên Windows

```powershell
Set-Location "C:\Gạo\Cognitive-Learn"
git fetch origin
git switch cp100-temporal-regression-gate
git pull origin cp100-temporal-regression-gate
npm run test:cp99:temporal-seed
npm test
npm run build
```

Nếu CP99 test độc lập PASS nhưng `npm test` FAIL ở một gate khác, ghi nhận đúng gate lỗi; không quy kết CP100 PASS toàn hệ thống.

## Trạng thái

- Patch được commit trên nhánh thử nghiệm: **đã tạo**.
- Main: **không thay đổi**.
- Production: **không deploy**.
- Merge PR: **chưa tạo**; chờ chạy kiểm thử runtime.
