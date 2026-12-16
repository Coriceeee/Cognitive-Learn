const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");

test("NOESIS home has one clear overview and hides technical detail until requested", () => {
  const page = read("src/page/lumen/LumenPage.tsx");
  const home = page.match(/\{view === "\/lumen" && <>[\s\S]*?<\/\>\}/)?.[0] ?? "";
  assert.ok(home.includes("<LumenOverview"));
  assert.ok(home.includes('mode="overview"'));
  assert.match(home, /<details className="cla-focus-disclosure noesis-home-more">/);
  assert.match(home, /<summary>Kiểm tra nguồn dữ liệu và cách NOESIS tạo kết quả<\/summary>/);
  assert.doesNotMatch(home, /<LumenIndexGuide/);
  assert.doesNotMatch(home, /<LumenObservationJourney[^>]*\/>\s*<LumenIndexGuide/);
});

test("NOESIS index page does not repeat the same metrics in a second chart", () => {
  const page = read("src/page/lumen/LumenPage.tsx");
  const indices = page.match(/\{view === "\/lumen\/indices" && <div id="lumen-indices">([\s\S]*?)<\/div>\}/)?.[1] ?? "";
  assert.ok(indices.includes("<LumenIndexGuide"));
  assert.doesNotMatch(indices, /<LumenSignalAtlas/);
});

test("each indicator shows a short meaning first and source/formula/limits only inside a closed disclosure", () => {
  const guide = read("src/page/lumen/components/LumenIndexGuide.tsx");
  assert.match(guide, /<details className="noesis-metric-details">/);
  assert.match(guide, /<summary>Xem nguồn, cách tính và giới hạn<\/summary>/);
  assert.match(guide, /Căn cứ thiết kế/);
  assert.match(guide, /Con số lấy từ đâu\?/);
  assert.match(guide, /AERA, APA &amp; NCME/);
  assert.match(guide, /Jansen et al\. \(2019\)/);
  assert.match(guide, /không xác nhận SCI\/MAS\/CSL\/CRI/);
  assert.match(guide, /Điều con số này không nói lên/);
  assert.match(guide, /Bảy chỉ báo trong hồ sơ/);
  assert.ok(guide.includes("NOESIS_COMPOSITE_SPEC.overallWeights.SCI"), "overall formula is rendered from the governed specification");
  assert.match(guide, /<details className="noesis-composite-details">/);
  assert.match(guide, /formula=\{item\.formula\}/);
});

test("overview only plots available source data and preserves partial observations", () => {
  const atlas = read("src/page/lumen/components/LumenSignalAtlas.tsx");
  assert.match(atlas, /mode === "overview"/);
  assert.match(atlas, /item\?\.available === true/);
  assert.match(atlas, /coreValues\.length > 0/);
  assert.match(atlas, /không phải điểm năng lực đã được kiểm định/);
  assert.match(atlas, /không được thay bằng 0/i);
});

test("student-facing typography uses readable body sizes and has responsive single-column fallbacks", () => {
  const css = read("src/styles/70-cla-visual-hierarchy.css");
  const entry = read("src/styles.css");
  assert.match(entry, /70-cla-visual-hierarchy\.css/);
  assert.match(css, /font-size: 15px/);
  assert.match(css, /line-height: 1\.7/);
  assert.match(css, /font-size: 16px/);
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /grid-template-columns: 1fr/);
});

test("Atlas source registry explains provenance and marks stale reviewed snapshots", () => {
  const registry = read("src/page/atlas/components/AtlasOfficialSourceRegistry.tsx");
  const sources = read("src/data/officialAdmissionSources.ts");
  assert.match(registry, /Nguồn dữ liệu và nguyên tắc lựa chọn/);
  assert.match(registry, /sourceRegistryNeedsReview/);
  assert.match(registry, /danh mục được rà soát thủ công, chưa phải luồng đồng bộ nội dung theo thời gian thực/);
  assert.match(registry, /Mở kho Admin để nhập và đối chiếu thông báo tuyển sinh mới/);
  assert.match(sources, /lastReviewedAt: "2026-12-16"/);
  assert.match(sources, /freshnessWindowDays: 14/);
});

test("technical details remain accessible and keyboard-operable through native disclosures", () => {
  const guide = read("src/page/lumen/components/LumenIndexGuide.tsx");
  const css = read("src/styles/70-cla-visual-hierarchy.css");
  assert.match(guide, /<details className="noesis-metric-details">/);
  assert.match(guide, /<summary>/);
  assert.match(css, /focus-visible|outline/);
});
