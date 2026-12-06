# CP123 — ATLAS to PRONOIA Explicit Goal Handoff

**Ngày:** 2026-12-06  
**Trạng thái:** AUTOMATED ACCEPTANCE PASS · BROWSER / REAL-ACCOUNT ACCEPTANCE PENDING  
**Branch:** `main`  
**Test commit:** `b9cc82fdd8461dccb10c84e164338519e794d31b`  
**UI consistency fix:** `c15b9219efc3ea7afcbad7db0cbced4a9431c82f`

## 1. Mục tiêu

Kiểm tra luồng chuyển một lựa chọn ngành/trường do học sinh chủ động chọn tại ATLAS sang bản nháp chiến lược PRONOIA, bảo đảm lựa chọn đúng tài khoản, đúng nguồn dữ liệu và không tự động biến thành điểm mục tiêu hoặc kết luận tuyển sinh.

CP123 bổ sung test contract và CI gate. Không thay đổi logic tuyển sinh, dữ liệu trường, schema Firebase hoặc hành vi của người học.

## 2. Luồng đã được kiểm tra

### 2.1. Tại ATLAS

Trong `src/page/atlas/components/AtlasAspirationDraftEditor.tsx`:
1. Học sinh chọn một chương trình/ngành trong sổ tay nguyện vọng nháp.
2. Hệ thống tạo mục tiêu chuyển tiếp có giới hạn trường dữ liệu và thời hạn.
3. Học sinh xác nhận trước khi rời ATLAS.
4. Hệ thống ghi nhận phiên bản nguồn và lựa chọn trong session-local decision ledger.
5. `pinDecisionHandoff(uid, "goal")` chỉ thành công khi các dependency cần thiết còn hiện hành.
6. Điều hướng đến `/pronoia/inputs`; nếu navigation không hoàn tất thì pending goal được xóa.
- Hộp thoại xác nhận dùng tên phân hệ chuẩn PRONOIA; không còn hiển thị tên legacy ORION cho học sinh.

### 2.2. Tại PRONOIA

Trong `src/page/orion/OrionPage.tsx`:
- Chỉ đọc pending goal khi owner của bản nháp trùng tài khoản Firebase hiện tại.
- Kiểm tra lại `checkDecisionHandoff(uid, "goal")` trước khi áp dụng.
- Hiển thị lựa chọn để học sinh xem lại.
- Học sinh phải bấm “Dùng mục tiêu này”; hệ thống không tự thay mục tiêu ngay khi mở trang.
- Nếu thay mục tiêu hiện tại và đã có dữ liệu mục tiêu cũ, hệ thống hỏi xác nhận trước khi thay.
- Việc áp dụng chỉ đổi tên mục tiêu; không tự tạo điểm mục tiêu, xác nhận đủ điều kiện tuyển sinh hoặc sinh xác suất trúng tuyển.

## 3. Ràng buộc dữ liệu

### Session-local ledger

`src/lib/studentDecisionSnapshot.ts`:
- Dependency của goal handoff: profile, transcript, goal và sources.
- Snapshot gắn owner UID và revision từng dependency.
- Thay đổi transcript hoặc nguồn làm snapshot trở thành STALE.
- Tài khoản khác không thể đọc hoặc sử dụng handoff.
- Ledger là cơ chế kiểm tra tính nhất quán trong phiên, **không phải ranh giới bảo mật hoặc bằng chứng nghiên cứu**.

### Admission goal

`src/lib/admissionGoalHandoff.ts`:
- In-memory only, cùng UID.
- Hết hạn sau 5 phút.
- Không dùng URL parameters, localStorage, sessionStorage hoặc Firestore.
- Chỉ chuyển thông tin ngành/trường/mã ngành/năm; không chuyển điểm.

### Sổ tay nguyện vọng

Bản nháp danh sách trong ATLAS được giữ tạm trong bộ nhớ của cùng phiên SPA khi học sinh chuyển giữa các trang ATLAS/PRONOIA, theo UID và TTL 30 phút (CP125). Không có dữ liệu nào được lưu lên máy chủ; bản nháp mất khi refresh, đóng tab, đăng xuất, đổi tài khoản hoặc quá TTL. Học sinh cần xuất JSON nếu muốn giữ toàn bộ thứ tự lâu dài hoặc qua lần tải trang tiếp theo.

## 4. Kiểm thử

Workflow: [CLA decision roadmap verification — run 47623519256](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47623519256)

CP123:
- 4/4 PASS.
- Thiếu một dependency thì không thể pin goal handoff.
- Thay revision nguồn làm snapshot STALE.
- Khác UID bị từ chối; thay transcript làm handoff STALE.
- Pending goal cùng UID và hết hạn 5 phút.
- UI ATLAS yêu cầu xác nhận trước chuyển.
- UI PRONOIA yêu cầu học sinh xác nhận trước áp dụng, không tự ghi đè mục tiêu khi vừa mở trang.

Hồi quy cùng workflow:
- CP121: 4/4 PASS.
- CP122: 4/4 PASS.
- CP119: 8/8 PASS.
- Full offline regression: PASS.
- TypeScript / API / production build: PASS.
- GitHub Actions: 41 bước SUCCESS, 1 bước SKIPPED có chủ đích (Vercel production status/API preflight), 0 FAILURE.
- Artifact: `Cognitive-Learn-FULL-c15b9219efc3ea7afcbad7db0cbced4a9431c82f`, ID `15976393119`, 45,989,055 bytes, hết hạn 2026-12-13.

## 5. Chưa nghiệm thu bằng trình duyệt

- [ ] Chọn một chương trình có nguồn tại ATLAS và xác nhận điều hướng sang PRONOIA.
- [ ] Xác nhận mục tiêu hiển thị đúng nhưng chưa tự áp dụng.
- [ ] Bấm “Dùng mục tiêu này” và xác nhận PRONOIA chỉ thay mục tiêu, không tự đặt điểm.
- [ ] Thử thay đổi profile/transcript/source revision giữa hai bước; handoff cũ phải bị từ chối.
- [ ] Thử chuyển tài khoản trong phiên; không được mang mục tiêu của tài khoản trước sang tài khoản sau.
- [ ] Xác nhận người học hiểu danh sách nguyện vọng được giữ tạm trong cùng phiên SPA, không lưu lên server; cần xuất JSON nếu muốn giữ qua refresh/đóng tab.

**Kết luận:** CP123 đạt automated acceptance và không yêu cầu thay đổi logic hiện hành. Chưa tuyên bố browser, Firebase real-account hoặc production acceptance.

## 6. Lệnh kiểm tra cục bộ

```powershell
npm run test:cp123:atlas-pronoia-handoff
npm run test:decision-handoff
npm run test:cp119:decision-path
npm run build
npm run dev
```

Chỉ chạy local để kiểm tra; không triển khai production.
