# CP122 — EVIDENTIA / PRAXIS Recovery and Contextual Handoff

**Ngày:** 2026-12-06  
**Trạng thái:** AUTOMATED ACCEPTANCE PASS · BROWSER / REAL-ACCOUNT ACCEPTANCE PENDING  
**Branch:** `main`  
**Implementation commits:** `af784d38b508f3618f17f6b30a3124a160a99321`, `953db6293e9f12687be7e263e01660c6686fdc8c`  
**Test correction:** `d6f6f142652e7a7fb7c90a6707b6de54eb3b4c07`

## 1. Mục tiêu

Khép vòng điều hướng từ hồ sơ quyết định EVIDENTIA về đúng hành động tiếp theo, đồng thời giúp học sinh phục hồi khi listener đọc lịch sử chu kỳ gặp lỗi hoặc chưa xác minh được dữ liệu máy chủ.

CP122 không tạo module mới, không thay đổi cấu trúc sáu phân hệ và không thay đổi mô hình, công thức, dữ liệu tuyển sinh hoặc claim khoa học.

## 2. Phát hiện

- EVIDENTIA đọc lịch sử chu kỳ qua hook dùng chung `useClosedLoopJourney`.
- Khi Firestore listener gặp lỗi terminal, listener cũ không tự hoạt động lại. EVIDENTIA hiển thị lỗi nhưng không có thao tác phục hồi.
- PRAXIS sử dụng cùng hook nhưng trạng thái `syncing` / `error` cũng chỉ hiển thị thông báo, chưa có nút thử kết nối lại.
- EVIDENTIA có liên kết chung tới PRONOIA và PRAXIS, nhưng từng chu kỳ chưa chỉ rõ bước kế tiếp dựa trên trạng thái ACTIVE / REVIEWED.

## 3. Thay đổi

### 3.1. Phục hồi listener đọc lịch sử

Trong `src/lib/useClosedLoopJourney.ts`:
- Bổ sung `retryVersion` để khởi tạo lại subscription khi người dùng yêu cầu.
- Bổ sung `retry()`: hủy hiệu lực các trang archive đang tải, xóa con trỏ phân trang và trạng thái server-confirmed cũ, chuyển UI về loading, sau đó re-subscribe qua `onAuthStateChanged`.
- Giữ nguyên owner check `auth.currentUser?.uid === currentUid`; không đọc dữ liệu từ UID do URL hoặc người dùng cung cấp.
- Không dùng cache làm dữ liệu đã xác minh và không tự ghi đè lịch sử lỗi/không nhất quán.

### 3.2. EVIDENTIA

Trong `src/page/evidentia/EvidentiaPage.tsx`:
- Trạng thái syncing có nút “Thử kết nối lại”.
- Trạng thái error có nút “Tải lại lịch sử từ máy chủ”.
- Mỗi chu kỳ ACTIVE dẫn đến `/praxis/checkin#cla-closed-loop`.
- Mỗi chu kỳ REVIEWED dẫn đến `/pronoia#cla-closed-loop`.
- Giữ EVIDENTIA ở chế độ chỉ đọc.

### 3.3. PRAXIS

Trong `src/components/journey/ClosedLoopPanel.tsx`:
- Dùng cùng `journey.retry` cho trạng thái syncing và error.
- Học sinh có thể phục hồi luồng đọc chu kỳ ngay trong trang PRAXIS, không phải rời trang hoặc đăng nhập lại.

### 3.4. Giao diện

Trong `src/styles/66-evidentia-passport.css`:
- Bổ sung kiểu cho vùng phục hồi và liên kết hành động theo chu kỳ.
- Giữ focus-visible và bố cục responsive hiện có.
- PRAXIS tái sử dụng style button của ClosedLoopPanel.

## 4. Bảo vệ dữ liệu và phạm vi

- Không tạo collection mới; tiếp tục dùng `learning_journeys/{uid}/cycles`.
- Không thay Firestore schema, Rules, tài khoản hoặc dữ liệu hiện có.
- Không thay đổi quyền truy cập EVIDENTIA / PRAXIS.
- Không thêm thao tác ghi vào EVIDENTIA.
- Không deploy Vercel hoặc Firebase.

## 5. Kiểm thử

Workflow: [CLA decision roadmap verification — run 47622707213](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47622707213)

| Bộ kiểm thử | Kết quả |
|---|---:|
| CP121 — first-use routing | 4/4 PASS |
| CP122 — EVIDENTIA / PRAXIS recovery | 4/4 PASS |
| CP119 — end-to-end decision path | 8/8 PASS |
| Full offline regression | PASS |
| TypeScript / API / production build | PASS |

GitHub Actions:
- 40 bước SUCCESS.
- 1 bước SKIPPED có chủ đích: Vercel production status/API preflight không chạy trong push workflow.
- 0 bước FAILURE.
- Artifact: `Cognitive-Learn-FULL-953db6293e9f12687be7e263e01660c6686fdc8c`, ID `15976795092`, 45,982,225 bytes, hết hạn 2026-12-13.

## 6. Còn phải nghiệm thu bằng trình duyệt

Automated tests không thay thế thao tác với Firebase và tài khoản thật. Các mục sau vẫn NOT TESTED cho tới khi có bằng chứng browser:

- [ ] EVIDENTIA: tạo lỗi đọc có kiểm soát, bấm “Tải lại lịch sử từ máy chủ”, xác nhận subscription được khôi phục.
- [ ] PRAXIS: thử trạng thái syncing và lỗi đọc, bấm “Thử kết nối lại” / “Tải lại chu kỳ từ máy chủ”.
- [ ] Chu kỳ ACTIVE: liên kết mở đúng biểu mẫu check-in PRAXIS.
- [ ] Chu kỳ REVIEWED: liên kết mở đúng bước lập kế hoạch mới tại PRONOIA.
- [ ] Đăng xuất/đổi tài khoản trong lúc trang đang tải; xác nhận dữ liệu cũ không xuất hiện.
- [ ] Responsive, bàn phím và focus-visible trên desktop/mobile.

**Kết luận:** CP122 đạt automated acceptance. Không tuyên bố đã nghiệm thu browser, real-account hoặc production. Chưa có lệnh deploy nào được thực hiện.

## 7. Lệnh kiểm tra cục bộ

```powershell
npm run test:cp121:student-first-action
npm run test:cp122:evidentia-recovery
npm run test:handover:cp115:evidentia
npm run test:handover:cp116:praxis
npm run test:cp119:decision-path
npm run build
npm run dev
```

Các lệnh trên chỉ kiểm tra local; không triển khai production.
