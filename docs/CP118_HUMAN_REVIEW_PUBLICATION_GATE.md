# CP118 — Human Review Gate for Public External Evidence

## Mục tiêu
Ngăn việc một lệnh CLI hoặc workflow tự động công bố benchmark ngoài hệ thống thành bằng chứng công khai khi chưa có người có trách nhiệm rà soát.

## Quy trình
1. Chạy benchmark từ revision HF đã pin và tạo aggregate JSON.
2. Dùng --prepare-review để tạo publication_review.json ở vùng private. Packet có trạng thái PENDING, report SHA-256, revision và source hashes.
3. Người rà soát độc lập/giám sát nghiên cứu kiểm tra license + attribution, hashes, split, metric, giới hạn external-only và việc không chứa raw rows/PII.
4. Người rà soát ghi approval reference, role, date, đổi status thành APPROVED_FOR_PUBLICATION và đánh dấu đầy đủ mọi check.
5. Chạy --publish-reviewed. Script tái tính report từ raw files và chỉ export nếu report SHA, revision, source hashes, reviewer role/ref/date và mọi checklist đều khớp.

## Điều kiện bắt buộc
- Review status phải là APPROVED_FOR_PUBLICATION.
- Reviewer role: INDEPENDENT_REVIEWER hoặc RESEARCH_SUPERVISOR.
- Reviewer ref phải là tham chiếu phê duyệt người thật; không chấp nhận bot/AI/test/fixture.
- Report SHA-256, pinned revision và per-subject source hashes phải trùng khớp chính xác.
- Tất cả review checks phải true.
- Ngày review phải hợp lệ và không ở tương lai.

## Giới hạn
Review JSON là hồ sơ kiểm soát, không phải chữ ký số. Nhóm nghiên cứu phải lưu bản phê duyệt có thẩm quyền bên ngoài. Không tự động công bố hoặc deploy; không có reviewer thật thì trạng thái vẫn PENDING và public export bị chặn.

## Kiểm thử
- npm run test:research:hf-ml-comparison
- npm run research:hf:external-benchmark

No Vercel deployment is part of CP118.
