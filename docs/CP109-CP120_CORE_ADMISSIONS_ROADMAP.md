# CP109–CP120 — Core Admissions Innovation Roadmap

## Product objective
Tập trung vào một giải pháp tư vấn tuyển sinh có căn cứ:
**Hồ sơ học tập → phân tích năng lực → dự báo điểm có giới hạn → tổ hợp môn → ngành nghề → trường/chương trình → chiến lược nguyện vọng → hỗ trợ tuyển sinh.**

Roadmap này được lập lại để khóa phạm vi công việc tiếp theo. Các tài liệu gốc hiện có đặc tả CP108/CP109, CP110 và các lộ trình nghiên cứu V4; chúng không chứa một checklist CP111–CP120 hoàn chỉnh đã được đóng băng. Vì vậy, CP112–CP120 dưới đây là kế hoạch làm việc được chuẩn hóa theo mục tiêu sản phẩm, không phải tuyên bố rằng danh sách này đã tồn tại trong tài liệu cũ.

## Checklist CP109–CP120

| CP | Phạm vi lớn | Tiêu chí hoàn tất |
|---|---|---|
| CP109 | Student First Experience | Một hành trình học sinh rõ ràng; hồ sơ, phân tích, tuyển sinh, kế hoạch; giữ sáu không gian và các chốt GPA. **Đã hợp nhất vào main.** |
| CP110 | Astryx Design Foundation | Tích hợp nền giao diện Astryx mà không viết lại ứng dụng, không phá route, dữ liệu hoặc nhận diện CLA. **CI PASS; tiếp tục xác nhận hình ảnh trên trình duyệt local.** |
| CP111 | Explainable Admission Decision Trace | Giải thích từng tổ hợp, điểm thành phần, dữ liệu thiếu, năm/loại nguồn/ngày rà soát. **Đã triển khai trên main; CI PASS.** |
| CP112 | Academic Record & Score Projection | Chuẩn hóa học bạ theo học kỳ/môn; hỗ trợ hồ sơ thiếu học kỳ mà không tự bù điểm; phân biệt học bạ, thi thử, dự báo và điểm chính thức. **Đã triển khai; full CI PASS.** |
| CP113 | Prediction & Model Evidence | Rà soát baseline và ML/XGBoost; kiểm tra leakage, chia tập theo thời gian, metric, calibration và giới hạn dự báo; không quảng cáo mô hình chưa được kiểm định. **Đã triển khai model card và công khai giới hạn; CI PASS.** |
| CP114 | Exam Subject Combination Strategy | Đề xuất cặp môn từ môn học sinh xác nhận, điểm quan sát và tổ hợp có nguồn; giải thích thứ tự theo bằng chứng; không suy ra môn đã học chỉ từ điểm học bạ. **Đã hoàn thiện lớp giải thích xếp hạng; chờ full CI.**
| CP115 | Career & Major Recommendation | Kết nối năng lực, sở thích và điều kiện ngành; giải thích tiêu chí phù hợp và các điểm còn thiếu; không áp đặt một nghề duy nhất. |
| CP116 | National University & Program Evidence | Mở rộng danh mục trường/ngành bằng nguồn chính thức; version theo năm, cơ sở, phương thức, thang điểm và ngày rà soát; không tuyên bố bao phủ toàn quốc khi chưa đủ chứng cứ. |
| CP117 | Admission Fit & Aspiration Strategy | Đối chiếu đúng cùng phương thức/năm/thang điểm; phân nhóm lựa chọn khi đủ dữ liệu; sắp xếp nguyện vọng có ràng buộc và để học sinh quyết định cuối cùng. |
| CP118 | Grounded Admissions Assistant | Gemini trả lời tuyển sinh dựa trên nguồn chính thức, trích dẫn và ngày dữ liệu; biết từ chối kết luận khi thiếu nguồn; không tự tạo điều kiện hay xác suất đỗ. |
| CP119 | End-to-End Student Validation | Kiểm thử hành trình thật từ hồ sơ đến nguyện vọng; kiểm tra quyền, cách ly tài khoản, GPA gate, responsive, accessibility và các tình huống dữ liệu thiếu. |
| CP120 | Research Evidence & Release Candidate | Đóng gói bằng chứng kỹ thuật/khoa học, giới hạn, báo cáo, ảnh demo, kịch bản bảo vệ và checklist phát hành; chỉ deploy khi có lệnh cho phép rõ ràng. |

## Quy tắc phạm vi
- Mỗi CP là một gói công việc lớn, không chia thành các CP con để báo cáo tiến độ.
- Ưu tiên trực tiếp vào tư vấn tuyển sinh; bỏ các tiện ích không đóng góp cho hành trình quyết định chính.
- Giao diện hướng tới học sinh; Nexus là không gian vận hành quản trị, không phải phân hệ dành cho phụ huynh/giáo viên.
- Không thay đổi Firebase schema/Rules, quyền, dữ liệu production hoặc mô hình live nếu CP đó không có yêu cầu và kiểm thử riêng.
- Không gán xác suất trúng tuyển cho chỉ số heuristic hoặc dữ liệu chưa hiệu chuẩn.
- Không dùng dữ liệu synthetic làm bằng chứng kết quả thực tế.
- Mọi thay đổi tiếp tục thực hiện trực tiếp trên `main`; không tự merge nhánh trung gian.
- Vercel production luôn bị khóa cho đến khi người dùng cho phép triển khai rõ ràng.

## Current checkpoint
- CP109: merged.
- CP110: CI passed; browser visual acceptance is still separate.
- CP111: implemented on main; decision-roadmap CI passed on commit `94b14f5dac4377e34f14ac68294155402e9c1ae2`.
- CP112: implemented on main; full offline regression and production build passed on commit `19404954d345535668802d2900cd9959e5820d75`.
- CP112: implemented on main; full offline regression and production build passed on commit `19404954d345535668802d2900cd9959e5820d75`.
- CP113: model card, fixed prototype target disclosure and unused-feature disclosure implemented on main; prediction-safety tests and production build passed on commit `48cfafe839869caf012e146b3aa7fa11516d3be7`.
- Next: CP114 — Exam Subject Combination Strategy.
