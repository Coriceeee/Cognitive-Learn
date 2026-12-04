import appLogo from "../../assets/logo cla.png";
import UserMenu from "../../components/common/UserMenu";
import { useIsAdmin } from "../../lib/useIsAdmin";
import "../../styles.css";

type GuideStep = {
  number: string;
  name: string;
  role: string;
  input: string;
  output: string;
  status: "ready" | "partial" | "manual";
  href: string;
  secondaryHref?: string;
  secondaryLabel?: string;
};

const steps: GuideStep[] = [
  {
    number: "01",
    name: "SEED · Bản sắc học tập",
    role: "Bước 1 · Hồ sơ học tập — tạo hồ sơ của bạn",
    input: "Thông tin học sinh, mục tiêu ngành/trường, 4 môn lựa chọn và điểm các học kỳ bạn hiện có. Kỳ hoặc môn chưa có điểm cứ để trống.",
    output: "Hồ sơ được lưu và GPA được đối chiếu theo dữ liệu hợp lệ. CLA không tự điền điểm cho phần còn thiếu.",
    status: "ready",
    href: "/student/profile",
  },
  {
    number: "02",
    name: "LUMEN · Dấu vân tay trí tuệ",
    role: "Bước 2 · Phân tích năng lực sau khi lưu hồ sơ",
    input: "Hồ sơ Seed, các chỉ báo hành vi tự báo cáo và lịch sử Cognitive nếu đã có nhiều lần đo.",
    output: "Các chỉ số thử nghiệm, điểm mạnh và khoảng trống; dự báo chỉ hiển thị khi dữ liệu đáp ứng điều kiện. Gemini giải thích bổ sung khi được gọi.",
    status: "partial",
    href: "/lumen",
  },
  {
    number: "03",
    name: "ATLAS · Bản đồ tương lai",
    role: "Bước 3 · Khám phá ngành, trường và tuyển sinh",
    input: "Hồ sơ, điểm môn, năm tuyển sinh và nguồn chính thức. Admission Engine cần dữ liệu chương trình đã được đưa vào và xác minh.",
    output: "Thông tin ngành/trường, tổ hợp và phương thức khi nguồn có đủ trường dữ liệu. Danh mục nguồn không đồng nghĩa đã bao phủ mọi ngành hoặc trường.",
    status: "partial",
    href: "/atlas",
  },
  {
    number: "04",
    name: "ORION · Kiến trúc tương lai",
    role: "Bước 4 · Lập kế hoạch để đạt mục tiêu",
    input: "Điểm hiện tại từ Seed khi có; học sinh nhập điểm mục tiêu từng môn, ngành mục tiêu và số tuần còn lại.",
    output: "Môn ưu tiên, ba kịch bản và hành động theo tuần bằng công thức quy tắc; không phải dự báo ML đã kiểm định.",
    status: "partial",
    href: "/orion",
  },
  {
    number: "04",
    name: "ORION + PULSE · Kế hoạch & theo dõi",
    role: "Bước 4 · Chọn chiến lược, ghi nhận thực hiện và đánh giá lại",
    input: "Điểm hiện tại, điểm mục tiêu, thời gian còn lại, kịch bản học tập và các lần check-in do bạn tự báo cáo.",
    output: "Kế hoạch theo tuần, nhật ký thực hiện và phần đối chiếu trước–sau khi có dữ liệu phù hợp. Pulse chưa tự tổng hợp đầy đủ mọi kết quả liên phân hệ; một số thông tin vẫn do học sinh tự cập nhật.",
    status: "partial",
    href: "/orion",
    secondaryHref: "/pulse",
    secondaryLabel: "Mở theo dõi tiến độ",
  },
];

const supportStep: GuideStep = {
  number: "↗",
  name: "HAVEN · Hành trang thế giới",
  role: "Học bổng & tài chính · Không bắt buộc, mở khi cần",
  input: "Thư viện học bổng có nguồn; GPA và tiếng Anh có thể lấy từ bảng điểm. Các thông tin về áp lực tài chính cần học sinh nhập.",
  output: "Điều kiện, chứng từ cần kiểm tra, liên kết nguồn chính thức và công cụ mô phỏng hỗ trợ. Checklist hiện chỉ giữ trong phiên trang.",
  status: "partial",
  href: "/haven/scholarships",
};

function StatusLabel({ status }: { status: GuideStep["status"] }) {
  if (status === "ready") return <span className="cla-guide-status is-ready">Đã có luồng chính</span>;
  if (status === "manual") return <span className="cla-guide-status is-manual">Còn nhập thủ công</span>;
  return <span className="cla-guide-status is-partial">Một phần đã hoạt động</span>;
}

export default function StudentGuidePage() {
  const isAdmin = useIsAdmin();

  return (
    <main className="cla-ops-guide-page">
      <header className="cla-ops-guide-header">
        <a href="/student" aria-label="Về tổng quan học sinh"><img src={appLogo} alt="Cognitive Learn AI" /></a>
        <div><span>CLA · HƯỚNG DẪN SỬ DỤNG</span><strong>Cách sử dụng CLA</strong></div>
        <UserMenu />
      </header>

      <section className="cla-ops-guide-shell">
        <a className="cla-ops-back" href="/student">← Quay lại tổng quan</a>
        <section className="cla-ops-hero">
          <span>BẮT ĐẦU · DÀNH CHO HỌC SINH</span>
          <h1>Đi theo 4 chặng để tìm hướng đi phù hợp.</h1>
          <p>Hành trình chính gồm 4 chặng: hồ sơ → phân tích → chọn ngành/trường → lập kế hoạch và theo dõi. Tên SEED, LUMEN, ATLAS, ORION và PULSE là tên kỹ thuật phía sau; bạn chỉ cần làm theo hướng dẫn. HAVEN là phần bổ trợ khi cần học bổng hoặc tính chi phí; chatbot nổi có thể hỗ trợ ở mọi bước.</p>
          <div className="cla-ops-hero-actions">
            <a href="/student/profile" className="is-primary">Tạo hồ sơ của tôi ↗</a>
            <a href="/student/transcript">Mở bảng điểm ↗</a>
          </div>
        </section>

        <section className="cla-ops-mode-grid" aria-label="Chọn cách sử dụng">
          <article>
            <span className="cla-ops-kicker">BẮT ĐẦU TẠI ĐÂY</span>
            <h2>Dùng dữ liệu của chính bạn</h2>
            <ol>
              <li>Đăng nhập bằng tài khoản học sinh của bạn.</li>
              <li>Mở “Tôi muốn trở thành” để nhập thông tin và mục tiêu; nhập điểm đã có, ô chưa có điểm cứ để trống.</li>
              <li>Chọn 4 môn tự chọn và kiểm tra điểm trung bình (GPA).</li>
              <li>Nhấn lưu. Khi đã cập nhật hồ sơ, mở LUMEN — Dấu vân tay trí tuệ để tìm hiểu các chỉ số.</li>
            </ol>
            <a href="/student/profile">Mở hồ sơ ↗</a>
          </article>
          <article className={isAdmin ? "is-admin" : ""}>
            <span className="cla-ops-kicker">CÁCH 2 · CẦN HƯỚNG DẪN THÊM</span>
            <h2>{isAdmin ? "Dùng hồ sơ minh họa" : "Khi chưa có đủ dữ liệu"}</h2>
            {isAdmin ? (
              <>
                <ol>
                  <li>Mở Seed Profile trong phiên Admin.</li>
                  <li>Chọn “Nạp hồ sơ demo 3 năm”. Dữ liệu chỉ điền vào biểu mẫu, chưa tự lưu.</li>
                  <li>Kiểm tra nội dung rồi nhấn “Lưu hồ sơ học tập”.</li>
                  <li>Dữ liệu demo được lưu dưới chính tài khoản Admin, không giả làm học sinh thật.</li>
                </ol>
                <a href="/student/profile?from=admin">Mở Seed Demo Admin ↗</a>
              </>
            ) : (
              <>
                <p>Chưa có đủ điểm hoặc chưa rõ bắt đầu từ đâu? Bạn có thể tạo hồ sơ với thông tin hiện có rồi bổ sung dần. Không cần nhập dữ liệu giả để mở các phân hệ.</p>
                <p>Trước khi xem phân tích, hãy kiểm tra các môn và kỳ học trên trang bảng điểm. CLA sẽ ghi rõ những phần chưa đủ dữ liệu.</p>
                <a href="/student/transcript">Mở bảng điểm của tôi ↗</a>
              </>
            )}
          </article>
        </section>

        <section className="cla-ops-section">
          <div className="cla-ops-section-heading"><span>HÀNH TRÌNH CHÍNH · 4 CHẶNG</span><h2>Từ hồ sơ đến kế hoạch hành động</h2><p>Đi theo thứ tự này khi mới sử dụng. Mỗi chặng sử dụng dữ liệu phù hợp từ chặng trước; phần chưa đủ dữ liệu sẽ được thông báo rõ.</p></div>
          <div className="cla-ops-step-list">
            {steps.map(step => (
              <article className="cla-ops-step" key={step.number}>
                <div className="cla-ops-step-number">{step.number}</div>
                <div className="cla-ops-step-body">
                  <div className="cla-ops-step-title"><div><h3>{step.name}</h3><small>{step.role}</small></div><StatusLabel status={step.status} /></div>
                  <div className="cla-ops-io-grid"><div><strong>Đầu vào</strong><p>{step.input}</p></div><div><strong>Đầu ra</strong><p>{step.output}</p></div></div>
                  <div className="cla-ops-step-links"><a href={step.href}>Mở chức năng ↗</a>{step.secondaryHref && <a href={step.secondaryHref}>{step.secondaryLabel ?? "Mở thêm"} ↗</a>}</div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="cla-ops-section cla-ops-support-section">
          <div className="cla-ops-section-heading">
            <span>KHÔNG GIAN BỔ TRỢ · TÙY CHỌN</span>
            <h2>Học bổng và tài chính</h2>
            <p>Không cần hoàn thành HAVEN để sử dụng hành trình chính. Mở phần này khi bạn muốn tìm cơ hội học bổng, kiểm tra điều kiện hoặc ước tính chi phí.</p>
          </div>
          <article className="cla-ops-step">
            <div className="cla-ops-step-number">{supportStep.number}</div>
            <div className="cla-ops-step-body">
              <div className="cla-ops-step-title">
                <div><h3>{supportStep.name}</h3><small>{supportStep.role}</small></div>
                <StatusLabel status={supportStep.status} />
              </div>
              <div className="cla-ops-io-grid">
                <div><strong>Bạn cần cung cấp</strong><p>{supportStep.input}</p></div>
                <div><strong>Bạn nhận được</strong><p>{supportStep.output}</p></div>
              </div>
              <a href={supportStep.href}>Tìm hiểu học bổng ↗</a>
            </div>
          </article>
        </section>

        <section className="cla-ops-section cla-ops-dataflow">
          <div className="cla-ops-section-heading"><span>CÁCH CLA SỬ DỤNG DỮ LIỆU</span><h2>Dữ liệu được chuyển qua các bước ra sao?</h2></div>
          <div className="cla-ops-flow-grid">
            <article><strong>01 · SEED</strong><p>Lưu hồ sơ và bảng điểm của bạn. Đây là nguồn đầu vào; điểm chưa có vẫn để trống.</p></article>
            <i>→</i>
            <article><strong>02 · LUMEN</strong><p>Đọc hồ sơ và lịch sử Cognitive; các chỉ số hiện là proxy theo quy tắc thử nghiệm.</p></article>
            <i>→</i>
            <article><strong>03 · ATLAS</strong><p>Đối chiếu hồ sơ với dữ liệu chương trình và nguồn tuyển sinh có sẵn, theo năm cụ thể.</p></article>
          </div>
          <div className="cla-ops-flow-grid is-second-row">
            <article><strong>04 · ORION + PULSE</strong><p>Chọn kịch bản, thực hiện kế hoạch, check-in và đánh giá lại khi có dữ liệu phù hợp. Một số thông tin vẫn do học sinh tự cập nhật.</p></article>
            <article><strong>TRỢ LÝ CLA</strong><p>Chatbot nổi hỗ trợ hỏi đáp và hướng dẫn sử dụng ở mọi bước; không phải một chặng riêng.</p></article>
          </div>
          <p className="cla-ops-data-note">Lưu ý: HAVEN là chức năng bổ trợ. Kết quả mỗi phân hệ phụ thuộc dữ liệu và nguồn thực tế hiện có; đường dẫn đến một chức năng không đồng nghĩa chức năng đó đã hoàn thiện toàn bộ.</p>
        </section>

        <section className="cla-ops-next-actions">
          <div>
            <span>{isAdmin ? "KIỂM THỬ QUẢN TRỊ" : "BƯỚC TIẾP THEO"}</span>
            <h2>{isAdmin ? "Kiểm thử bằng hồ sơ minh họa" : "Sẵn sàng bắt đầu hành trình?"}</h2>
            <p>{isAdmin
              ? "Admin có thể nạp preset demo trong Seed để kiểm tra giao diện. Dữ liệu này là synthetic, chỉ phục vụ kiểm thử và không được dùng làm bằng chứng nghiên cứu."
              : "Tạo hồ sơ bằng thông tin bạn đang có, lưu lại rồi mở LUMEN để xem phân tích. Bạn có thể bổ sung dữ liệu còn thiếu sau; CLA sẽ không tự tạo điểm thay bạn."}</p>
          </div>
          <a href={isAdmin ? "/student/profile?from=admin" : "/student/profile"}>{isAdmin ? "Mở preset demo" : "Tạo hồ sơ của tôi"} ↗</a>
        </section>
        <p className="cla-ops-assistant-note">Cần trợ giúp? Mở chatbot nổi ở góc màn hình để hỏi về cách sử dụng CLA hoặc chuyển đến đúng phân hệ.</p>
      </section>
    </main>
  );
}
