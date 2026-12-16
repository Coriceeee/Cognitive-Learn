# CP144 — Hồ sơ hướng nghiệp cá nhân v2

## Mục tiêu

Mở rộng hồ sơ hướng nghiệp ATLAS từ tự đánh giá 9 nhóm nghề sang một hồ sơ có cấu trúc gồm hoạt động quan tâm, kỹ năng tự đánh giá, giá trị nghề nghiệp, môi trường làm việc, trải nghiệm và minh chứng do học sinh mô tả.

## Dữ liệu được lưu

- `ratings`: mức quan tâm 0–4 ở 9 nhóm khám phá hiện có.
- `conditionAnswers`: câu trả lời tự đối chiếu YES / NO / UNSURE.
- `activities`: tối đa 6 hoạt động quan tâm từ danh mục cố định.
- `skills`: kỹ năng tự đánh giá 0–4; không phải điểm năng lực đã kiểm định.
- `values`: tối đa 5 giá trị nghề nghiệp ưu tiên.
- `workPreferences`: tối đa 5 đặc điểm môi trường làm việc mong muốn.
- `experienceSummary`: mô tả dự án, câu lạc bộ, cuộc thi, tình nguyện hoặc kinh nghiệm (tối đa 1.200 ký tự).
- `evidenceSummary`: mô tả sản phẩm, chứng nhận, portfolio hoặc phản hồi có thể đối chiếu (tối đa 800 ký tự).

## Lưu trữ và migration

- Collection: `career_exploration_profiles/{uid}`; chủ sở hữu là UID đang đăng nhập.
- Schema v2 được ghi bằng transaction và revision tăng đúng một đơn vị.
- Schema v1 cũ vẫn đọc được; khi học sinh lưu lần tiếp theo, repository chuẩn hóa trường mới về giá trị rỗng và nâng cấp lên schema v2.
- Firestore Rules kiểm tra owner, product consent, danh mục enum, thang điểm, độ dài văn bản và revision.
- Không dùng localStorage/sessionStorage làm bản lưu thay thế; chỉ xác nhận dữ liệu sau khi đọc lại từ Firestore server.

## CLA Assistant

Trợ lý cá nhân đọc hồ sơ đã xác minh trong luồng xử lý cục bộ. Các trường mới chỉ được diễn giải là tự khai; không tạo Career Fit probability, không tự động loại ngành và không gửi học bạ/hồ sơ hướng nghiệp sang Gemini.

## Giới hạn khoa học

Đây là hồ sơ khám phá và tự phản ánh, không phải trắc nghiệm tâm lý, thang đo năng lực nghề nghiệp đã chuẩn hóa, dự báo thành công nghề nghiệp hoặc bằng chứng tuyển sinh. Kỹ năng tự đánh giá cần được đối chiếu với sản phẩm và phản hồi thực tế. Học sinh luôn là người quyết định.

## Kiểm thử

- `npm run test:cp144:career-profile` hoặc `node --experimental-strip-types --test tests/cp144-career-exploration-profile.test.mjs`.
- `npm run test:rules:cp143:emulator` chạy trên Firestore Emulator demo; không kết nối production.
- `npm test` và production build là cổng hồi quy bắt buộc.
