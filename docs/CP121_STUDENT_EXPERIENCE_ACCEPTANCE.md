# CP121 — Student Experience Acceptance

**Ngày cập nhật:** 2026-12-06  
**Trạng thái:** AUTOMATED ACCEPTANCE PASS · VISUAL BROWSER ACCEPTANCE PENDING  
**Nhánh:** `main`  
**Implementation commits:** `0d66ab2981e4318ef3f96a8465d54dac9a242e19`, `206ed5ccd6adf682cda716be525628e4423f2df5`  
**Test-contract commits:** `8e12b4c1a43e6f4aad40b4160ffa8475b0950438`, `8bf8b410b570ee458b33a9ca74bb8af166b412cf`, `99200194abf9abe5cf7277a81418e5863a414b62`

## 1. Mục tiêu

Kiểm tra và giảm ma sát trong lần sử dụng đầu tiên của học sinh: từ Dashboard đến đúng biểu mẫu cần hoàn thành, đồng thời giữ đường quay lại phù hợp khi dữ liệu học lực chưa sẵn sàng.

CP121 không thay thế giao diện, không đổi cấu trúc menu đã chốt và không viết lại sáu phân hệ. Phạm vi triển khai lần này tập trung vào đích điều hướng đầu tiên và đường khắc phục trạng thái học bạ.

## 2. Phát hiện từ source audit

Dashboard đã có một CTA theo trạng thái hồ sơ và hành trình bốn bước. Tuy nhiên, học sinh mới được điều hướng đến `/origo` — trang tổng quan ORIGO — rồi mới phải bấm tiếp để mở biểu mẫu `/origo/profile`.

Đây là một thao tác trung gian không cần thiết: CTA ghi “Tạo hồ sơ học tập” nhưng chưa đưa người học đến nơi thực hiện hành động đó.

Ngoài ra, đường dẫn rà soát học lực cần phân biệt hai tình huống:
- Dữ liệu thiếu/không nhất quán: cần mở vùng chỉnh sửa hồ sơ và bảng điểm.
- Đang xác minh hoặc không thể tải: cần giữ trang bảng điểm để xem trạng thái và thử đồng bộ lại.

## 3. Thay đổi đã triển khai

### 3.1. Đích bắt đầu cho học sinh mới

Trong `src/page/seed/StudentPage.tsx`:
- Tài khoản học sinh thông thường chưa có hồ sơ được đưa thẳng đến `/origo/profile`.
- Chế độ xem thử của Admin vẫn dùng `/student/profile?from=admin`.
- CTA chính trên Dashboard và bước đầu tiên của LearningCircuit tiếp tục dùng chung `profilePath`; không tạo hai đường dẫn khác nhau cho cùng một hành động.

### 3.2. Điều hướng khắc phục dữ liệu

- Trạng thái GPA `MISMATCH`, `INCOMPLETE`, `LEGACY`: mở `/origo/profile#cla-seed-section-transcript` để đến vùng hồ sơ/học bạ cần rà soát.
- Trạng thái `loading`, `syncing`, `error`, `signed-out`: giữ đường dẫn `/origo/transcript` để xem trạng thái tải, đăng nhập hoặc thao tác thử đồng bộ lại.
- Điều kiện bảo vệ phân tích không thay đổi: NOESIS chỉ được mở từ CTA chính khi hồ sơ và GPA đã vượt qua kiểm tra server-confirmed hiện hành.

### 3.3. Liên thông từ NOESIS đến ATLAS và PRONOIA

- Giữ đường khám phá ngành/trường qua ATLAS.
- Chuẩn hóa liên kết chiến lược từ NOESIS sang `/pronoia/scenarios` và tên hiển thị PRONOIA; bỏ nhãn ORION cũ khỏi hành trình học sinh.
- Các đường dẫn legacy `/orion` vẫn được giữ trong hệ thống để tương thích ngược, nhưng không tiếp tục quảng bá trong liên kết mới của học sinh.

### 3.4. Kiểm soát phạm vi

- Không đổi Firebase schema, Firestore Rules, collection, tài khoản hoặc dữ liệu người học.
- Không thay đổi tên, thứ tự hay cấu trúc sáu phân hệ.
- Không thay đổi mô hình dự báo, công thức chỉ số hoặc dữ liệu tuyển sinh.
- Không deploy Vercel hoặc Firebase.

## 4. Kiểm thử và bằng chứng

### CP121 contract tests

File: `tests/cp121-student-first-action.test.cjs`

Kết quả trên GitHub Actions:
- 4/4 test PASS.
- Kiểm tra đích biểu mẫu cho học sinh mới.
- Kiểm tra đường sửa học bạ và đường thử đồng bộ.
- Kiểm tra bảo toàn route của Admin preview và hành trình bốn bước.
- Kiểm tra NOESIS chuyển sang đúng ATLAS và PRONOIA bằng tên/route chuẩn.

### Hồi quy liên quan

- CP110 Astryx foundation/integration/workspace/student guidance: PASS.
- CP108 student-experience contract: cập nhật assertion cũ vốn khóa cứng đường dẫn `/origo/transcript`.
- CP111 ORIGO workspace: cập nhật assertion cũ vốn yêu cầu CTA học sinh mới đi đến `/origo`.
- CP111 ORIGO workspace và các kiểm thử liên quan: PASS.
- CP119 end-to-end handoff contract: 8/8 test PASS; NOESIS → PRONOIA dùng route chuẩn `/pronoia/scenarios`, không yêu cầu route legacy.
- CP119 end-to-end handoff contract: cập nhật assertion từ route legacy ORION sang route chuẩn PRONOIA; các bằng chứng admission và NOESIS safety vẫn được giữ nguyên.

### Full verification

Workflow: [CLA decision roadmap verification — run 47621902272](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47621902272)

- 39 bước SUCCESS.
- 1 bước SKIPPED có chủ đích: Vercel production status/API preflight vì đây là push workflow, không phải production-authorized dispatch.
- 0 bước FAILURE.
- Full offline regression: PASS.
- TypeScript, API và production build: PASS.
- Full source artifact: `Cognitive-Learn-FULL-99200194abf9abe5cf7277a81418e5863a414b62` (45,980,515 bytes; artifact ID `15976051407`; hạn lưu 2026-12-13).

## 5. Những gì chưa được nghiệm thu

Các kiểm thử trên là kiểm thử hợp đồng mã nguồn và build. Chúng **không thay thế** việc mở trình duyệt và thao tác bằng tài khoản thật.

Còn cần:
- [ ] Mở local build bằng tài khoản demo học sinh chưa có hồ sơ; xác nhận CTA đi thẳng vào biểu mẫu ORIGO.
- [ ] Lưu hồ sơ demo; xác nhận quay lại Dashboard và CTA chuyển đúng sang NOESIS sau khi GPA được xác minh.
- [ ] Thử trạng thái học bạ thiếu/không khớp; xác nhận trang mở đúng vùng chỉnh sửa.
- [ ] Thử trạng thái lỗi hoặc đang đồng bộ; xác nhận trang bảng điểm hiển thị đúng thông báo và nút thử lại.
- [ ] Kiểm tra trực quan desktop/mobile, focus bàn phím và các trạng thái tải/lỗi.
- [ ] Kiểm tra cách ly tài khoản bằng hai tài khoản demo riêng biệt.

**Kết luận:** CP121 đã hoàn tất phần sửa đích điều hướng đầu tiên và đạt automated acceptance. Chưa tuyên bố hoàn tất nghiệm thu trải nghiệm người dùng cho đến khi hoàn thành browser visual acceptance và account-path validation.

## 6. Lệnh kiểm tra cục bộ

```powershell
npm run test:cp121:student-first-action
npm run test:cp110:student-guidance
npm run test:cp111:origo-workspace
npm run build
npm run dev
```

Chỉ chạy local để kiểm tra. Các lệnh trên không triển khai production.
