const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

test("CP136-01: student dashboard states the admissions and career-guidance purpose", () => {
  const page = read("src/page/seed/StudentPage.tsx");
  assert.match(page, /Hiểu năng lực\.<br\/><span>Chọn ngành, trường có căn cứ\.<\/span>/);
  assert.match(page, /Cognitive Learn AI giúp bạn phân tích học bạ, khám phá ngành và trường, đối chiếu thông tin tuyển sinh và lập kế hoạch học tập/);
  assert.match(page, /phương thức, năm và nguồn tuyển sinh/);
  assert.match(page, /bạn luôn là người quyết định/);
  assert.doesNotMatch(page, /Hiểu mình trước\./);
});

test("CP136-02: login screen states the product purpose without rendering a fabricated sample result", () => {
  const login = read("src/page/auth/LoginPage.tsx");
  assert.match(login, /Hiểu rõ hôm nay,/);
  assert.match(login, /Hệ thống trí tuệ nhân tạo hỗ trợ phân tích năng lực, định hướng nghề nghiệp và tư vấn tuyển sinh cho học sinh THPT/);
  assert.match(login, /className="cla-login-purpose"/);
  assert.doesNotMatch(login, /Hồ sơ minh họa|Dữ liệu mẫu|Kịch bản điểm|Điểm dự báo/);
});

test("CP136-02: public about page explains the concrete student outcome", () => {
  const page = read("src/page/main/AboutPage.tsx");
  assert.match(page, /lựa chọn ngành, trường và chiến lược tuyển sinh có căn cứ/);
  assert.match(page, /phân tích học lực, khám phá ngành nghề/);
  assert.match(page, /Mô phỏng và lập kế hoạch đạt nguyện vọng/);
});

test("CP136-03: operating guide explains workflow, data provenance and admissions terminology", () => {
  const guide = read("src/page/seed/StudentGuidePage.tsx");
  for (const phrase of [
    "Từ học bạ đến ngành học, trường đại học và kế hoạch tuyển sinh",
    "Thông tin được lấy từ đâu và vì sao được sử dụng?",
    "DỮ LIỆU TUYỂN SINH",
    "DỮ LIỆU NGHIÊN CỨU",
    "PHƯƠNG THỨC XÉT TUYỂN",
    "TỔ HỢP XÉT TUYỂN",
    "ĐIỂM CHUẨN LỊCH SỬ",
    "không đồng nghĩa với xác suất trúng tuyển",
    "chưa tự đồng bộ trực tiếp theo thời gian thực",
    "không tự lấy phương thức năm trước làm phương thức năm nay"
  ]) assert.ok(guide.includes(phrase), "Missing guide content: " + phrase);
});

test("CP136-04: first-use guide starts from admissions and career decisions, not module jargon", () => {
  const guide = read("src/components/common/StudentGuidedTour.tsx");
  assert.match(guide, /Tìm ngành phù hợp, chọn trường có căn cứ/);
  assert.match(guide, /phân tích năng lực học tập|phân tích học lực/);
  assert.match(guide, /phương thức tuyển sinh/);
  assert.match(guide, /không cần biết tên các phân hệ/i);
});

test("CP136-05: NOESIS separates theoretical basis, current source fields, formulas and validation limits", () => {
  const guide = read("src/page/lumen/components/LumenIndexGuide.tsx");
  const adapter = read("src/lib/cognitiveAdapter.ts");
  assert.match(guide, /basis: string/);
  assert.match(guide, /Căn cứ thiết kế/);
  assert.match(guide, /Con số lấy từ đâu/);
  assert.match(guide, /Điều con số này không nói lên/);
  assert.match(guide, /AERA, APA &amp; NCME/);
  assert.match(guide, /Meaning Alignment Score/);
  assert.match(guide, /Động lực tự đánh giá [(]proxy hiện tại[)]/);
  assert.match(read("src/engines/cognitive/cognitiveEngine.ts"), /Meaning Alignment Score [(]proxy thử nghiệm[)]/);
  assert.match(guide, /Jansen et al\. \(2019\)/);
  assert.match(adapter, /actionConsistency → studyConsistency → planCompletionRate/);
  assert.match(adapter, /motivationLevel → motivation/);
  assert.match(adapter, /learningStrategy/);
});

test("CP136-06: admission registry exposes source provenance and a stale-data review gate", () => {
  const registry = read("src/page/atlas/components/AtlasOfficialSourceRegistry.tsx");
  const data = read("src/data/officialAdmissionSources.ts");
  assert.match(data, /lastReviewedAt: "2026-11-11"/);
  assert.match(data, /freshnessWindowDays: 14/);
  assert.match(data, /weekly_source_watch_with_human_review/);
  assert.match(registry, /Nguồn dữ liệu và nguyên tắc lựa chọn/);
  assert.match(registry, /sourceRegistryNeedsReview/);
  assert.match(registry, /chưa phải luồng đồng bộ nội dung theo thời gian thực/);
  assert.match(registry, /Mở kho Admin để nhập và đối chiếu thông báo tuyển sinh mới/);
  const workflow = read(".github/workflows/cla-admission-source-watch.yml");
  assert.match(workflow, /cron: "0 2 \* \* 1"/);
  assert.match(workflow, /Create Admin review issue/);
  assert.match(workflow, /Required human review/);
  assert.match(read("tools/atlas_admission_source_watch.mjs"), /does not interpret, approve or publish admission methods/);
});
