# CP124 — Runtime Validation for ATLAS → PRONOIA Admission Goals

**Ngày:** 2026-12-06  
**Trạng thái:** AUTOMATED ACCEPTANCE PASS · BROWSER / REAL-ACCOUNT ACCEPTANCE PENDING  
**Branch:** `main`  
**Baseline parent:** `38e79f6b150a1d7c1aa334442c48a59f20f38dc6`

## 1. Mục tiêu

Bảo vệ luồng chuyển mục tiêu từ ATLAS sang PRONOIA trước dữ liệu nguồn có kiểu sai hoặc cấu trúc không hợp lệ ở runtime. TypeScript chỉ hỗ trợ kiểm tra lúc biên dịch; dữ liệu từ API/catalogue không được mặc định là hợp lệ khi chạy.

## 2. Thay đổi

Trong `src/lib/admissionGoalHandoff.ts`:

- Kiểm tra runtime payload phải là object thường, không phải `null`, array hoặc primitive.
- Kiểm tra UID là chuỗi không rỗng, không chỉ chứa khoảng trắng và không vượt giới hạn UID của Firebase Auth.
- Kiểm tra ba trường văn bản đúng kiểu; chuẩn hóa Unicode NFC, gom khoảng trắng và thay ký tự điều khiển bằng khoảng trắng.
- Giới hạn trường theo code point: majorName 120, universityName 120, majorCode 30; không cắt đôi surrogate pair.
- Kiểm tra year là safe integer trong khoảng 2000–2100.
- Kiểm tra clock và thời điểm hết hạn hữu hạn.
- Whitelist đúng bốn trường được phép chuyển; các trường thừa như score/eligibility không được mang sang PRONOIA.
- Giữ TTL 5 phút, in-memory only, same-UID; một lần stage không hợp lệ sẽ xóa pending cũ (fail closed).

Không thay đổi Firestore, Rules, mô hình tuyển sinh, điểm số hoặc xác suất.

## 3. Kiểm thử mới

File: `tests/cp124-admission-goal-validation.test.mjs`

- Payload null/array/primitive/field sai kiểu không làm throw.
- Năm dạng string, decimal, ngoài miền, NaN và Infinity bị từ chối.
- UID rỗng/sai kiểu/quá dài và clock không hữu hạn bị từ chối.
- Unicode và whitespace được chuẩn hóa; giới hạn code point đúng.
- Extra fields không được chuyển tiếp.
- Payload mới không hợp lệ xóa handoff cũ thay vì để dữ liệu cũ tồn tại.

## 4. Kiểm thử và bằng chứng

Workflow: [CLA decision roadmap verification — run 47624325631](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47624325631)

- CP124 runtime validation: **4/4 PASS**.
- CP121 first-use routing: **4/4 PASS**.
- CP122 EVIDENTIA / PRAXIS recovery: **4/4 PASS**.
- CP123 ATLAS → PRONOIA handoff: **4/4 PASS**.
- CP119 student decision path: **8/8 PASS**.
- Full offline regression suite: PASS.
- TypeScript API + production build: PASS.
- CP98 Firebase Spark + Vercel Gemini API contract: PASS.
- GitHub Actions: **42 bước SUCCESS, 1 bước SKIPPED có chủ đích, 0 FAILURE**.
- Vercel production preflight bị SKIPPED vì workflow chạy theo push; không có deploy nào được thực hiện.
- Artifact: `Cognitive-Learn-FULL-e55ca8fc1aba5ca0634e66e24c5d088e64729230`, ID `15977191497`, 45,992,541 bytes, hết hạn 2026-12-13.

Các vòng CI đầu tiên phát hiện và giúp sửa hai trường hợp biên trước khi chốt:
- Regex control-character chưa tương thích parser TypeScript; đổi sang dải hex escape.
- Đồng hồ `Number.MAX_VALUE` là finite nhưng không phải safe integer; chuyển gate sang `Number.isSafeInteger(now)`.

**Kết luận:** CP124 đạt automated acceptance trên commit nêu trên. Chưa nghiệm thu browser hoặc tài khoản Firebase thật.

## 4. Phạm vi nghiệm thu

CP124 chỉ xác nhận runtime contract của hàm chuyển mục tiêu. Nó không chứng minh nguồn tuyển sinh đúng/còn hiệu lực, không xác nhận eligibility, không xác nhận tài khoản Firebase thật hoặc browser behavior.

## 5. Không thực hiện

- Không thay đổi route hoặc UI.
- Không tạo collection hay ghi dữ liệu lên Firebase.
- Không thay đổi dữ liệu người dùng, Rules hoặc secrets.
- Không deploy Vercel/Firebase.

## 6. Lệnh kiểm tra

```powershell
npm run test:cp124:admission-goal-validation
npm run test:cp123:atlas-pronoia-handoff
npm run test:decision-handoff
npm run build
```

Các lệnh trên chỉ kiểm tra; không triển khai production.
