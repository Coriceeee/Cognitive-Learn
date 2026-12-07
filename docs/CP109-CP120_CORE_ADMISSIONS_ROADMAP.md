# CP109–CP120 — Core Admissions Innovation Roadmap

## Product objective
Tập trung vào một giải pháp tư vấn tuyển sinh có căn cứ:
**Hồ sơ học tập → phân tích năng lực → dự báo điểm có giới hạn → tổ hợp môn → ngành nghề → trường/chương trình → chiến lược nguyện vọng → hỗ trợ tuyển sinh.**

Roadmap này khóa phạm vi CP109–CP120 theo mục tiêu sản phẩm. Các trạng thái bên dưới phân biệt rõ kiểm thử kỹ thuật, mức độ phủ dữ liệu và bằng chứng khoa học; CI PASS không đồng nghĩa mô hình đã được kiểm định hoặc sản phẩm đã được phép phát hành.

## Checklist CP109–CP120

| CP | Phạm vi lớn | Tiêu chí và trạng thái hiện tại |
|---|---|---|
| CP109 | Student First Experience | Một hành trình học sinh rõ ràng; hồ sơ, phân tích, tuyển sinh, kế hoạch; giữ sáu không gian và các chốt GPA. **DONE — đã hợp nhất vào main; student-experience regression PASS.** |
| CP110 | Astryx Design Foundation | Tích hợp nền giao diện Astryx mà không viết lại ứng dụng, không phá route, dữ liệu hoặc nhận diện CLA. **CI PASS — foundation, integration, workspace, first-use guidance và CP109 regression đều PASS trên main; xác nhận hình ảnh tại trình duyệt local vẫn chờ.** |
| CP111 | Explainable Admission Decision Trace | Giải thích từng tổ hợp, điểm thành phần, dữ liệu thiếu, năm/loại nguồn/ngày rà soát. **CI PASS — trace và provenance contracts đã chạy.** |
| CP112 | Academic Record & Score Projection | Chuẩn hóa học bạ theo học kỳ/môn; hỗ trợ hồ sơ thiếu học kỳ mà không tự bù điểm; phân biệt học bạ, thi thử, dự báo và điểm chính thức. **CI PASS — transcript coverage và NOESIS contracts đã chạy; thiếu dữ liệu không tự chuyển thành 0.** |
| CP113 | Prediction & Model Evidence | Rà soát baseline và ML/XGBoost; kiểm tra leakage, metric, calibration và giới hạn dự báo; không quảng cáo mô hình chưa được kiểm định. **CI PASS về disclosure/safety; readiness cho kết quả học sinh CLA vẫn NOT_EVALUABLE, không được tuyên bố độ chính xác hoặc hiệu quả.** |
| CP114 | Exam Subject Combination Strategy | Đề xuất cặp môn từ môn học sinh xác nhận, điểm quan sát và tổ hợp có nguồn; giải thích thứ tự theo bằng chứng; không suy ra môn đã học chỉ từ điểm học bạ. **CI PASS — subject-combination, source và validation contracts đã chạy.** |
| CP115 | Career & Major Recommendation | Kết nối năng lực, sở thích và điều kiện ngành; giải thích tiêu chí phù hợp và các điểm còn thiếu; không áp đặt một nghề duy nhất. **CI PASS — rubric khám phá nghề và quyết định đa tiêu chí hoạt động; đây chưa phải thang đo tâm trắc đã kiểm định, không tạo xác suất phù hợp nghề.** |
| CP116 | National University & Program Evidence | Mở rộng danh mục trường/ngành bằng nguồn chính thức; version theo năm, cơ sở, phương thức, thang điểm và ngày rà soát; không tuyên bố bao phủ toàn quốc khi chưa đủ chứng cứ. **CI PASS cho registry/discovery/source contracts; độ phủ thực tế vẫn từng phần, chưa được chứng minh là toàn quốc.** |
| CP117 | Admission Fit & Aspiration Strategy | Đối chiếu đúng cùng phương thức/năm/thang điểm; phân nhóm lựa chọn khi đủ dữ liệu; sắp xếp nguyện vọng có ràng buộc và để học sinh quyết định cuối cùng. **CI PASS — quy tắc tuyển sinh 2026, tối đa 15 nguyện vọng và giới hạn đào tạo giáo viên NV1–NV5; không suy ra xác suất đỗ.** |
| CP118 | Grounded Admissions Assistant | Trợ lý trả lời từ nguồn tuyển sinh có căn cứ, trích dẫn và năm dữ liệu; biết từ chối kết luận khi thiếu nguồn; không tự tạo điều kiện hay xác suất đỗ. **CI PASS cho source routing, context, abstention và API contracts; live production Gemini smoke test chưa chạy.** |
| CP119 | End-to-End Student Validation | Kiểm thử hành trình từ hồ sơ đến nguyện vọng; kiểm tra quyền, cách ly tài khoản, GPA gate và tình huống dữ liệu thiếu. **CI PASS cho end-to-end decision-path contracts; kiểm thử trực quan trên trình duyệt và tài khoản thật vẫn chờ.** |
| CP120 | Research Evidence & Release Candidate | Đóng gói bằng chứng kỹ thuật/khoa học, giới hạn, báo cáo, ảnh demo, kịch bản bảo vệ và checklist phát hành; chỉ deploy khi có lệnh cho phép rõ ràng. **RC kỹ thuật đã đóng gói; phát hành cuối cùng CHƯA ĐƯỢC CHẤP THUẬN vì còn visual acceptance, live preflight và human research review.** |

## Quy tắc phạm vi
- Mỗi CP là một gói công việc lớn, không chia thành các CP con để báo cáo tiến độ.
- Ưu tiên trực tiếp vào tư vấn tuyển sinh; bỏ các tiện ích không đóng góp cho hành trình quyết định chính.
- Giao diện hướng tới học sinh; Nexus là không gian vận hành quản trị, không phải phân hệ dành cho phụ huynh/giáo viên.
- Không thay đổi Firebase schema/Rules, quyền, dữ liệu production hoặc mô hình live nếu CP đó không có yêu cầu và kiểm thử riêng.
- Không gán xác suất trúng tuyển cho chỉ số heuristic hoặc dữ liệu chưa hiệu chuẩn.
- Không dùng dữ liệu synthetic hoặc external làm bằng chứng kết quả thực tế của học sinh CLA.
- Theo Master Handover hiện hành, mọi thay đổi chỉ ở workspace cô lập; tuyệt đối không push, tạo PR, merge hoặc fast-forward lên `main`.
- Vercel production luôn bị khóa cho đến khi người dùng cho phép triển khai rõ ràng.

## Current checkpoint — verified 2026-12-06
- Main verification baseline: `9aa378abb9c8bb68522172ae34d97f4fff33e7a6`.
- GitHub Actions run [47556044591](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47556044591): **SUCCESS** — 38 steps succeeded, 1 optional Vercel preflight step skipped, 0 failed.
- CP110: Astryx foundation, integration, workspace, student guidance and CP109 student-experience regressions PASS on the same main verification run.
- Full offline regression, CP75 UX audit, CP79 theme, Seed–ATLAS bridge, CP83 operations, CP111–CP119 contracts, TypeScript/API build and CP98 Spark–Vercel contract PASS.
- Full tracked-source ZIP: artifact `Cognitive-Learn-FULL-9aa378abb9c8bb68522172ae34d97f4fff33e7a6`; 45,970,346 bytes; expires 2026-12-12. The artifact is available from the Actions run above.
- External UCI benchmark workflow [47534634818](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47534634818): **SUCCESS** for the pinned external Student Performance dataset; it uploaded aggregate-only evidence and a PENDING human-review packet. No public UCI report was published.
- Research readiness remains `NOT_EVALUABLE`: no approved observational CLA cohort is present; `modelPromotionAllowed=false`. The scope-gate smoke fixture is correctly `BLOCKED` with zero eligible rows because all rows are synthetic.
- Benchmark manifest status is template-only: model evaluation NOT RUN, gold criteria review NOT DONE, scientific claim NOT EVALUABLE.
- CP120 release decision: **technical RC prepared, not released**. Local browser visual acceptance, real-account Firebase validation, live Gemini/Vercel preflight and independent human publication review remain pending. No Vercel or Firebase deployment was performed.

## Numbering note — separate research sidecar
The core product roadmap uses CP117 for Admission Fit & Aspiration Strategy and CP118 for Grounded Admissions Assistant. The research sidecar documents also use the labels CP117 (external XGBoost evidence display) and CP118 (human publication review gate); these are a separate research workstream. Its benchmark workflow passed, but its publication review remains PENDING and public export remains disabled. See [CP120 final acceptance](CP120_FINAL_ACCEPTANCE.md).

## Next actions
1. Complete local browser visual review on the exact main commit and capture genuine screenshots; do not substitute mockups.
2. Validate login, student-account isolation and the complete student path with a dedicated demo account; do not use real student PII.
3. Keep external ML evidence private until a traceable independent reviewer completes every review check.
4. Do not promote a prediction model or make CLA effectiveness claims until an approved observational cohort and research protocol are available.
5. Run the optional production API preflight only after the user explicitly authorizes it and supplies the approved endpoint configuration.
6. Deploy only after a separate, explicit user instruction.


## Current execution override — 2026-12-06 17:34 ICT
- Latest inspected main commit: `9172f2634ad858e2c3bbf59677d4097beb1c89f8`.
- GitHub Actions run [47639172721](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47639172721): SUCCESS; optional Vercel preflight skipped. Vercel status contexts separately report build-rate-limit.
- Local isolated focused validation: 314 passing test executions across CP110/CP109, CP111–CP119, CP97/98, Assistant/NEXUS and research safety gates; not a substitute for full build, browser E2E, Firebase Emulator or production validation.
- CP110 remains PARTIAL until browser visual/accessibility acceptance and clean dependency install/build are completed.
- CP118 remains PARTIAL: static graph identified 37 unreachable candidates; none were removed pending owner/runtime review.
- CP120 remains BLOCKED / NOT AUTHORIZED. CLA prediction readiness remains NOT_EVALUABLE and synthetic-only intake remains BLOCKED.
- Active safety override: local isolated workspace only. No push, PR, merge, fast-forward, Vercel deploy, Firebase deploy, production Rules/schema/data change.
