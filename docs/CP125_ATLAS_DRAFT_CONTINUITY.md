# CP125 — Same-Session ATLAS Aspiration Draft Continuity

**Ngày:** 2026-12-06  
**Trạng thái:** AUTOMATED ACCEPTANCE PASS · BROWSER / REAL-ACCOUNT ACCEPTANCE PENDING  
**Branch:** `main`  
**Implementation commits:** `552837aefa4a05da39d118841a6eaf16f973823e`, `88e7ff5562de8536134a7e3d1ca7d581bb614525`

## 1. Mục tiêu

Giữ danh sách nguyện vọng học sinh tự sắp xếp khi điều hướng giữa các trang trong cùng phiên trình duyệt. Trước CP125, `AtlasAspirationDraftEditor` dùng state cục bộ của component; khi rời ATLAS để sang PRONOIA, component unmount và toàn bộ danh sách nháp còn lại biến mất.

## 2. Thay đổi

### Session store

Thêm `src/lib/atlasAspirationDraftSession.ts`:
- Chỉ lưu trong bộ nhớ JavaScript của tab; không dùng Firestore, localStorage hoặc sessionStorage.
- Gắn với UID Firebase Auth hiện tại; tài khoản khác không đọc được bản nháp của tài khoản trước.
- Xóa bản nháp khi đổi tài khoản hoặc đăng xuất.
- Auth observer có vòng đời module, tiếp tục lắng nghe kể cả khi component ATLAS đã unmount; đăng xuất/đổi UID vẫn xóa bản nháp.
- TTL 30 phút tính từ lần cập nhật gần nhất; xóa khi hết hạn hoặc đồng hồ lùi.
- Giới hạn 15 nguyện vọng; kiểm tra cấu trúc tối thiểu và trả về defensive copy.
- Không đưa UID hoặc điểm số vào file JSON export.

### ATLAS editor

Trong `src/page/atlas/components/AtlasAspirationDraftEditor.tsx`:
- Khởi tạo danh sách từ session store.
- Ghi lại mọi thay đổi thêm/sửa thứ tự/xóa/nhập JSON vào session store.
- Giữ danh sách còn lại khi chuyển sang PRONOIA rồi quay lại ATLAS trong cùng phiên.
- Thông báo rõ dữ liệu chỉ tạm trong phiên; tải lại trang, đóng tab, đăng xuất hoặc đổi tài khoản sẽ xóa.
- Hộp thoại chuyển mục tiêu không còn cảnh báo sai rằng toàn bộ danh sách mất ngay khi rời ATLAS.

## 3. Kiểm thử mới

File: `tests/cp125-atlas-draft-continuity.test.mjs`

- Restore same UID và defensive-copy.
- Cross-UID isolation và clear khi account khác đọc.
- TTL 30 phút và backward-clock fail-closed.
- Invalid UID/clock, hơn 15 mục hoặc item sai schema bị từ chối.
- Owner-scoped clear không xóa bản nháp của tài khoản khác.
- UI sử dụng auth listener, memory store và không có browser/database persistence.

Kiểm thử contract cũ của ATLAS aspiration editor được cập nhật để xác nhận state khởi tạo từ session store.

## 4. Kiểm thử và bằng chứng

Workflow: [CLA decision roadmap verification — run 47625669911](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47625669911)

- CP125 same-session draft continuity: **7/7 PASS**.
- CP124 runtime admission-goal validation: **4/4 PASS**.
- CP123 ATLAS → PRONOIA handoff: **4/4 PASS**.
- CP122 EVIDENTIA / PRAXIS recovery: **4/4 PASS**.
- CP121 student first-use routing: **4/4 PASS**.
- CP119 end-to-end decision path: **5/5 PASS** (latest workflow run).
- Full offline regression suite: PASS.
- TypeScript API + production build: PASS.
- GitHub Actions: **43 bước SUCCESS, 1 bước SKIPPED có chủ đích, 0 FAILURE**.
- Vercel production preflight SKIPPED vì push workflow; không có deployment.
- Artifact: `Cognitive-Learn-FULL-8611ecc479bd3a535537faa8d805d09361f29411`, ID `15977886049`, 45,998,794 bytes, hết hạn 2026-12-13.

**Kết luận:** CP125 đạt automated acceptance. Browser/real-account acceptance vẫn chưa được thực hiện; unit/contract tests không thay thế thao tác trực quan bằng tài khoản QA.

## 4. Giới hạn

Đây là tính liên tục trong cùng tab/phiên SPA, không phải autosave hoặc backup:
- Không khôi phục sau refresh, đóng tab hoặc crash trình duyệt.
- Không đồng bộ đa thiết bị.
- Không biến bản nháp thành hồ sơ đăng ký chính thức.
- Không xác minh eligibility, điểm chuẩn hoặc tính đúng của nguồn tuyển sinh.

## 5. Không thực hiện

Không đổi Firestore schema/Rules, không thêm collection, không sửa dữ liệu người học, không thay logic tuyển sinh và không deploy Vercel/Firebase.

## 6. Lệnh kiểm tra

```powershell
npm run test:cp125:atlas-draft-continuity
npm run test:aspiration-draft
npm run test:cp123:atlas-pronoia-handoff
npm run build
```
