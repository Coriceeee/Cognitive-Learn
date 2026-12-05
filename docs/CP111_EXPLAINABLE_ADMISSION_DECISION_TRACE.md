# CP111 — Explainable Admission Decision Trace

## Mục tiêu
Làm rõ căn cứ của từng kết quả đối chiếu ngành/trường trong Atlas: năm áp dụng, loại nguồn, ngày rà soát, tổ hợp được ánh xạ và điểm từng môn. Học sinh nhìn thấy vì sao một tổ hợp khớp, dữ liệu nào còn thiếu và giới hạn nào chưa thể kết luận.

## Phạm vi triển khai
- Bổ sung score trace cho từng tổ hợp: môn, điểm quan sát và trạng thái OBSERVED / MISSING / NOT_SEPARATELY_SCORED.
- Chỉ tính tổng tham khảo khi đủ điểm của tất cả môn trong tổ hợp.
- Điểm 0 là quan sát hợp lệ; dữ liệu thiếu không được thay bằng 0.
- Điểm Công nghệ chung không được dùng thay cho Công nghệ Công nghiệp hoặc Công nghệ Nông nghiệp khi nguồn tách định hướng.
- Hiển thị năm áp dụng, loại nguồn, ngày rà soát mới nhất và số tổ hợp đã/chưa ánh xạ.
- Giữ nguyên phân biệt giữa khớp tổ hợp, đủ điều kiện tuyển sinh, điểm chuẩn và xác suất trúng tuyển.

## Bất biến
- Không thay đổi Firebase, Rules, auth, hồ sơ học tập, GPA, admission cutoffs hoặc dữ liệu nguồn.
- Không suy ra xác suất trúng tuyển.
- Không biến chương trình chưa có ánh xạ tổ hợp thành không đủ điều kiện.
- Không dùng điểm học bạ/thi thử/kịch bản làm điểm THPT chính thức.
- Giữ nguyên route và cấu trúc sáu không gian học sinh.

## Kiểm thử
- `npm run test:cp111:admission-trace`
- `npm test`
- `npm run build`

## Giới hạn nghiệm thu
CI và test hợp đồng không thay thế browser QA trên desktop/mobile, live account test hoặc production smoke. CP111 không mở khóa Vercel deployment.


## Execution record
- Implemented directly on `main` in commit `94b14f5dac4377e34f14ac68294155402e9c1ae2`.
- GitHub Actions decision-roadmap verification passed, including the CP111 contract tests, full offline regression suite, and production build.
- Browser visual review remains a separate local acceptance step; CP111 does not authorize Vercel deployment.
