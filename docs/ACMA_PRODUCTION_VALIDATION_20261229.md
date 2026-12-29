# ACMA — phương pháp kiểm chứng tái lập (29/12/2026)
Nguồn: commit bfd43a27aeb52c5d92f464e91ae1dfe38eb69eab. ATLAS gọi exploreCareer(ratings,evidence,combine?weight:null) trong AtlasCareerExploration.tsx. Phiên bản career-exploration-rubric-v2. Legacy careerEngine/careerScoring tồn tại nhưng không phải hàm này; chưa xác định đầy đủ mọi call site legacy. Không gọi NOESIS, Gemini hoặc ML để tính điểm tại luồng này.

## Câu hỏi phù hợp mã nguồn
Trên cùng hồ sơ, kết hợp học lực theo nhóm môn và sở thích tự báo cáo với trọng số người học chọn trước khi xem kết quả có tăng Hit@3 so với các đối chứng? Đây là đề xuất điều chỉnh theo triển khai thực tế; cần giáo viên thông qua trước thực nghiệm. Không tuyên bố tác động của NOESIS đối với xếp hạng. M2 và M3 giống nhau khi trọng số 50 và dữ liệu giống nhau.

## Công thức
I=25r, r nguyên 0–4. A=10 × trung bình điểm môn ánh xạ cùng học kỳ, làm tròn 2 chữ số. P=round2(w I+(1−w) A), w=phần trăm sở thích/100. Cần cả I,A và trọng số hợp lệ, kể cả w=0 hoặc 1. Không đổi thiếu thành 0. 9 nhóm: technology (Toán,Tin), engineering (Toán,Lý), health (Sinh,Hóa), business (Toán,GDKT&PL), humanities (Văn,Sử), science (Toán,Lý,Hóa), law (Văn,GDKT&PL). education/creative không ánh xạ môn, vẫn khám phá được, không có P. Rubric do CLA đề xuất, chưa kiểm định tâm trắc/nghề nghiệp. Ví dụ 3/4, Toán 8, Tin 10, w=0,5 cho I=75,A=90,P=82,5. P không phải xác suất.

## NOESIS
cognitiveAdapter.ts: giới hạn 0–100, làm tròn nguyên; ưu tiên giá trị lưu trực tiếp hợp lệ. SCI: SCI/sci, actionConsistency, studyConsistency, planCompletionRate; MAS: MAS/mas, motivationLevel,motivation; CSL: CSL/csl,learningStrategy. GVI=min(100,20×số lần đổi mục tiêu/tháng). BDI=|tỷ lệ hoàn thành hiện tại−lần trước|. FRI=0,6×bỏ dở+0,4×chuyển ngữ cảnh. CRI=0,5 SCI+0,3 MAS+0,2 CSL khi đủ 3. cognitiveCompositeFormula.ts: tổng hợp 0,30 SCI+0,25 MAS+0,20 CSL+0,25 CRI khi đủ. GVI/BDI/FRI cao là tín hiệu cần xem xét, không chẩn đoán. CRI không phải phép đo độc lập. Missing có numeric 0 legacy nhưng được đánh dấu missingDimensions. Nguồn ORIGO/giá trị lưu trực tiếp; chưa phải thang chuẩn hóa, trọng số/ngưỡng chưa hiệu chuẩn khoa học.

## Thiết kế
M0 lấy academic; M1 interest; M2 gọi production w=50; M3 gọi production theo combine và weight thực tế. Top 3 trích xuất offline, UI hiện chỉ xác định ưu tiên cao nhất. Đồng hạng dùng ID ASCII tăng dần và ghi cờ ở biên 1/3; phải định trước khi xem nhãn. Phân tích chính paired trên cùng các nhóm đủ I/A, mỗi phương pháp có >=3 nhóm. Báo cáo native coverage và Hit@3 trên toàn bộ ca có đồng thuận (không đủ 3 tính không đạt), ca không đồng thuận và ca bị loại khỏi paired. Không đánh đồng kết quả conditional với tất cả hồ sơ. Báo cáo chênh lệch paired Hit@3 và khoảng 95% percentile bootstrap theo ca (5.000 lần, seed 20261229, không tính khoảng nếu n<2). Đồng thuận: Jaccard đa nhãn theo cặp, tỷ lệ tập nhãn giống hệt và tỷ lệ quyết định nhị phân theo nhóm; trung bình cặp trong ca rồi trung bình ca. Tỷ lệ nhị phân có thể cao do nhiều nhãn âm. Khoảng bootstrap mô tả mẫu, không chứng minh khả năng khái quát toàn quốc; mẫu nhỏ hoặc mọi chênh lệch bằng nhau có thể cho khoảng suy biến. Không tuyên bố vượt baseline nếu chưa có dữ liệu thật.

## Thực hiện
Chỉ dùng hồ sơ ẩn danh đã được phép nghiên cứu; không lấy Firestore production. 2–3 người đánh giá độc lập (ưu tiên 3), không thấy kết quả thuật toán; mỗi người chọn 1–3 nhóm. Đồng thuận quá bán từng nhóm. Chốt mẫu và trọng số trước, tách mẫu dùng phát triển khỏi kiểm tra. Cờ authorized và sameTermConfirmed không tự chứng minh quyền hoặc nguồn. Không commit hồ sơ, phiếu, kết quả thật. Dùng đường dẫn ngoài repo.
```
node --experimental-strip-types --test tests/cla-acma-production-replay.test.mjs
node --experimental-strip-types research/acma/replay.mjs research/acma/SYNTHETIC.json /path/outside-repo/result.json
```
Dữ liệu thật: mode AUTHORIZED_DEIDENTIFIED, authorized=true chỉ khi có căn cứ, sameTermConfirmed=true chỉ khi xác minh cùng kỳ. Báo cáo lưu commit, clean status, SHA-256 input, paired/native, ca sai, độ nhạy trọng số 0–100 bước 10, từng môn ±0,5. Dữ liệu synthetic không chứng minh hiệu quả thật. OULAD/UCI là tác vụ khác, khảo sát 315/306 không chứng minh Hit@3. Chưa nghiệm thu toàn CI, production, nghiên cứu thật.
