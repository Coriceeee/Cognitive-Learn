# CP120 — Final Acceptance & Release Candidate

**Ngày rà soát:** 2026-12-06  
**Trạng thái:** TECHNICAL RELEASE CANDIDATE — CHƯA PHÁT HÀNH  
**Main verification commit:** `9aa378abb9c8bb68522172ae34d97f4fff33e7a6`

## 1. Quyết định nghiệm thu

Bản mã nguồn hiện tại đã vượt qua bộ kiểm thử kỹ thuật chính, build TypeScript/API và đóng gói source ZIP. Đây là **release candidate kỹ thuật**, không phải xác nhận rằng mô hình dự báo đã được kiểm định khoa học, dữ liệu tuyển sinh đã phủ toàn quốc hoặc hệ thống đã được nghiệm thu trực quan trên trình duyệt.

**Không deploy Vercel hoặc Firebase.** Bước production API preflight của GitHub Actions được bỏ qua có chủ đích; không có thao tác phát hành production trong lần kiểm tra này.

## 2. Bằng chứng kỹ thuật

### Main verification

- Workflow: [CLA decision roadmap verification — run 47556044591](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47556044591)
- Commit: `9aa378abb9c8bb68522172ae34d97f4fff33e7a6`
- Kết quả: **38 bước SUCCESS, 1 bước SKIPPED, 0 bước FAILURE**.
- CP110: Astryx foundation, integration, workspace, student guidance và CP109 student-experience regression đều PASS.
- Full offline regression, CP75 UX audit, CP79 theme, Seed–ATLAS bridge và CP83 operations PASS.
- CP111 admission trace, CP112 transcript coverage/NOESIS, handover CP113–CP116, prediction safety/readiness gates, CP119 end-to-end decision path và CP97 data lineage PASS.
- TypeScript API + production build PASS.
- CP98 Firebase Spark + Vercel Gemini API contract PASS.
- Bước `Vercel production status and API preflight smoke check`: **SKIPPED** vì workflow được kích hoạt bằng push, không phải production-authorized workflow dispatch.

### Full source package

- Artifact: `Cognitive-Learn-FULL-9aa378abb9c8bb68522172ae34d97f4fff33e7a6`
- Kích thước: 45,970,346 bytes.
- SHA-256: `ce2495b7d6c0d1a279cb2a9142bb8057cb1729fe16b8af880c1ec91a6f21dc92`
- Hạn lưu artifact: 2026-12-12.
- [Mở run và tải Full Source ZIP](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47556044591/artifacts/15948360882)

ZIP được tạo từ tracked source của commit; không chứa `.env`, `node_modules`, virtual environment hoặc dữ liệu raw chưa được phép phát hành.

## 3. Bằng chứng nghiên cứu và giới hạn

### External UCI / XGBoost

- Workflow [CLA Hugging Face external ML benchmark — run 47534634818](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47534634818): SUCCESS.
- Đã chạy kiểm tra nguồn, các baseline Ridge/Random Forest/XGBoost theo hai môn của bộ Student Performance và tạo artifact tổng hợp.
- Artifact chỉ gồm manifest, aggregate metrics và review packet; không chứa hai tệp CSV raw.
- [Tải aggregate-only research artifact](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47534634818/artifacts/15938552999)
- Review packet ở trạng thái **PENDING**. Dòng log xác nhận: `CP118_REVIEW_TEMPLATE_READY: pending human sign-off; public export remains disabled`.
- Chưa có người phản biện độc lập ký duyệt; chưa công bố UCI/XGBoost report vào public research registry.

Bộ Student Performance là dữ liệu ngoài Việt Nam, từ hai trường tại Bồ Đào Nha. Kết quả chỉ là **external method-feasibility evidence**; không chứng minh hiệu quả trên học sinh Việt Nam hoặc học sinh CLA, không chứng minh quan hệ nhân quả và không được dùng để quảng cáo xác suất đỗ.

### CLA outcome readiness

Các tệp bằng chứng đang được giữ nguyên theo trạng thái thực:

| Bằng chứng | Trạng thái | Diễn giải |
|---|---|---|
| `research/evidence/CP115_PREDICTION_READINESS.json` | `NOT_EVALUABLE` | Chưa có cohort quan sát CLA được phê duyệt; `modelPromotionAllowed=false`. |
| `research/evidence/DATA_SCOPE_GATE_SMOKE_RESULT.json` | `BLOCKED` | 40/40 dòng là synthetic/demo; eligible_n = 0. Đây là chốt bảo vệ dữ liệu hoạt động đúng. |
| `research/evidence/benchmark_manifest_validation.json` | `TEMPLATE_MANIFEST_PASS` | 120 case ID mới được kiểm tra cấu trúc; model evaluation NOT RUN, gold criteria review NOT DONE, scientific claim NOT EVALUABLE. |
| Public UCI ML evidence | Chưa có | Không tạo public UCI/XGBoost report khi chưa có human approval. |

Không được đổi các trạng thái trên thành “đã kiểm định”, “độ chính xác cao”, “đã chứng minh hiệu quả” hoặc “đã hiệu chuẩn xác suất”.

## 4. Trạng thái chốt CP109–CP120

| CP | Kết quả kiểm tra | Còn giới hạn gì |
|---|---|---|
| CP109 | PASS | Cần kiểm tra trực quan trên trình duyệt local. |
| CP110 | PASS — toàn bộ Astryx và student-experience tests | Chưa có visual acceptance screenshot từ trình duyệt local. |
| CP111 | PASS — decision trace | Nguồn/ngày rà soát vẫn phụ thuộc dữ liệu nguồn thực tế. |
| CP112 | PASS — học bạ và NOESIS | Không suy diễn khi thiếu học kỳ hoặc dữ liệu không hợp lệ. |
| CP113 | PASS — model disclosure/safety | CLA prediction readiness NOT_EVALUABLE. |
| CP114 | PASS — subject combination | Phải đối chiếu đề án từng trường/năm. |
| CP115 | PASS — career/major rubric | Công cụ khám phá theo quy tắc, chưa phải phép đo tâm trắc được kiểm định. |
| CP116 | PASS — registry/discovery contracts | Độ phủ đại học/ngành chưa được chứng minh là toàn quốc. |
| CP117 | PASS — admission fit/aspiration policy | Không đưa xác suất đỗ; học sinh quyết định thứ tự cuối. |
| CP118 | PASS — grounded assistant contracts | Live Gemini production smoke chưa chạy; thiếu nguồn thì phải abstain. |
| CP119 | PASS — end-to-end decision-path contracts | Chưa thay thế kiểm thử tài khoản thật và visual browser acceptance. |
| CP120 | RC kỹ thuật đã đóng gói | Chưa được phép phát hành; chờ các chốt ở mục 5. |

## 5. Các chốt còn mở trước phát hành

- [ ] Visual acceptance trên trình duyệt local đúng commit đã nghiệm thu; chụp ảnh thật của ORIGO, NOESIS, ATLAS, PRONOIA, EVIDENTIA, PRAXIS.
- [ ] Đăng nhập và cách ly dữ liệu bằng tài khoản demo riêng; xác nhận không lộ dữ liệu người học khác.
- [ ] Live Gemini/API preflight sau khi có endpoint và cho phép rõ ràng; không đưa API key vào log hoặc ảnh chụp.
- [ ] Người phản biện độc lập hoàn thành publication review cho external XGBoost; giữ review record ở kho riêng, không commit dữ liệu nhạy cảm.
- [ ] Chỉ đánh giá hiệu lực dự báo CLA khi có cohort quan sát hợp lệ, consent/assent, quy trình ẩn danh, giao thức và phê duyệt nghiên cứu.
- [ ] Nhận lệnh triển khai production riêng biệt từ người dùng.

**Release gate hiện tại: BLOCKED / NOT AUTHORIZED.**

## 6. Kịch bản demo 10 phút

Dùng tài khoản demo và dữ liệu giả lập đã gắn nhãn; không nhập hồ sơ cá nhân thật. Chỉ trình diễn tính năng thực sự có trong build, không biến dữ liệu minh họa thành kết quả nghiên cứu.

| Thời gian | Phân hệ | Nội dung cần trình diễn |
|---|---|---|
| 00:00–00:40 | Mở đầu | Nêu vấn đề: học sinh cần đi từ hồ sơ có dữ liệu đến lựa chọn ngành/trường có căn cứ. |
| 00:40–02:00 | ORIGO | Tạo/xem hồ sơ, môn học và học bạ; chỉ ra cách hệ thống giữ trạng thái thiếu học kỳ thay vì tự điền 0. |
| 02:00–03:00 | NOESIS | Xem các chỉ báo, xu hướng và phần giải thích; nhấn mạnh đây là chỉ báo hỗ trợ, không phải chẩn đoán tâm lý hay xác suất tuyển sinh. |
| 03:00–05:00 | ATLAS | Chọn tổ hợp, tra ngành/trường, đối chiếu năm/phương thức và mở nguồn chính thức; chỉ rõ dữ liệu nào đã xác minh và dữ liệu nào còn thiếu. |
| 05:00–06:20 | PRONOIA | So sánh các kịch bản học tập/ngân sách; giải thích giả định và rủi ro, không tuyên bố xác suất đỗ. |
| 06:20–07:20 | EVIDENTIA | Mở hộ chiếu quyết định, xem đầu vào, phương án, phiên bản và giới hạn bằng chứng; không gọi đây là chữ ký số. |
| 07:20–08:20 | PRAXIS | Ghi nhận check-in, xem tiến độ và hành động tiếp theo; phân biệt tự báo cáo với dữ liệu đã xác minh. |
| 08:20–09:10 | CLA Assistant | Đặt một câu hỏi tuyển sinh; trình diễn nguồn được dẫn hoặc cách trợ lý từ chối khi thiếu nguồn. |
| 09:10–10:00 | Kết luận | Nêu điểm mạnh, giới hạn độ phủ dữ liệu và tình trạng nghiên cứu; không quảng cáo ML đã được kiểm định trên học sinh Việt Nam. |

### Câu chốt khi bảo vệ

“Cognitive Learn AI không thay học sinh quyết định và không hứa hẹn kết quả trúng tuyển. Hệ thống tổ chức dữ liệu học tập, giải thích các lựa chọn, đưa ra lộ trình có căn cứ và ghi nhận quá trình điều chỉnh; mọi kết luận đều phải đi kèm nguồn, giới hạn và mức độ tin cậy phù hợp.”

---

**Kết luận CP120:** đã có technical release candidate và source package tái lập được. Chưa có cơ sở để tuyên bố nghiệm thu phát hành cuối cùng hoặc triển khai production.


## 2026-12-06 — Current main snapshot and isolated revalidation addendum

The historical CP120 main-verification SHA and status table above predate the current source snapshot. This addendum is the controlling status for the 2026-12-06 snapshot. The latest inspected repository state is:

- Branch: `main`.
- Commit: `9172f2634ad858e2c3bbf59677d4097beb1c89f8`.
- GitHub Actions: [run #47639172721](https://github.com/Coriceeee/Cognitive-Learn/actions/runs/47639172721) — **SUCCESS** for `CLA decision roadmap verification`.
- The job includes CP121–CP126 checks, CP111–CP119 contracts, full offline regression, TypeScript API + production build, and CP98 Spark/Vercel API contract. The optional Vercel production preflight was skipped.
- Vercel status contexts on this commit reported `build-rate-limit`; this is separate from the successful GitHub Actions job and does not prove production deployment.
- Exact-main source artifact was retrieved into a local-only workspace. CP110/CP109 and selected CP111–CP119, CP97/98, Assistant/NEXUS and research test batches produced 314 passing test executions. Full local dependency install/build could not be repeated because npm registry DNS returned `EAI_AGAIN`.
- CP110 workflow safety was hardened only in the isolated local copy: read-only GitHub token permission, no CI lockfile writeback and no `git push` step. No remote file was modified.
- CP118 static dependency inventory is recorded in `docs/CP118_STATIC_DEPENDENCY_AUDIT_20261206.md`; 37 source files are candidates for review only, none were deleted.
- CLA prediction readiness remains `NOT_EVALUABLE`; the data-scope gate remains `BLOCKED` because all 40 fixture rows are synthetic and eligible_n is zero.

**Current release decision remains BLOCKED / NOT AUTHORIZED.** Browser visual acceptance, Firebase Emulator and real-account isolation, live Gemini/API preflight, independent external-ML publication review, and CP120 demo evidence replay remain outstanding. No Vercel/Firebase deployment, push, PR, merge or production data mutation was performed.
