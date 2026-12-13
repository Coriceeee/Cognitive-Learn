import appLogo from "../../assets/logo cla.webp";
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
    name: "Hồ sơ học tập",
    role: "Bước 1 · Hồ sơ học tập — nhập thông tin và học bạ của bạn",
    input: "Thông tin học sinh, mục tiêu ngành/trường, 4 môn lựa chọn và điểm các học kỳ bạn hiện có. Kỳ hoặc môn chưa có điểm cứ để trống.",
    output: "Hồ sơ được lưu và GPA được đối chiếu theo dữ liệu hợp lệ. CLA không tự điền điểm cho phần còn thiếu.",
    status: "ready",
    href: "/origo/profile",
  },
  {
    number: "02",
    name: "Phân tích năng lực",
    role: "Bước 2 · Phân tích năng lực — xem bảy chỉ báo và giới hạn dự báo sau khi lưu hồ sơ",
    input: "Hồ sơ học tập, thói quen tự báo cáo và lịch sử theo dõi nếu đã có nhiều lần ghi nhận.",
    output: "Các chỉ số thử nghiệm, điểm mạnh và khoảng trống; dự báo chỉ hiển thị khi dữ liệu đáp ứng điều kiện. Trợ lý CLA có thể giải thích thêm khi bạn cần.",
    status: "partial",
    href: "/noesis",
  },
  {
    number: "03",
    name: "Ngành và trường",
    role: "Bước 3 · Bản đồ tương lai — khám phá ngành, trường và tuyển sinh",
    input: "Hồ sơ học tập, điểm môn, năm tuyển sinh và thông tin tuyển sinh từ nguồn chính thức đã được đối chiếu.",
    output: "Thông tin ngành, trường, tổ hợp và phương thức khi nguồn có đủ dữ liệu. CLA sẽ cho biết khi chưa có thông tin để đối chiếu.",
    status: "partial",
    href: "/atlas",
    secondaryHref: "/atlas/study-abroad",
    secondaryLabel: "Khám phá du học quốc tế",
  },
  {
    number: "04",
    name: "Mô phỏng và chiến lược đạt nguyện vọng",
    role: "Bước 4 · So sánh kịch bản, chọn chiến lược và theo dõi tiến độ",
    input: "Học lực đã đối soát, mục tiêu ngành/trường, điểm mục tiêu, thời gian còn lại, điều kiện thực tế và các lần check-in do bạn tự báo cáo.",
    output: "Các kịch bản có điều kiện, ưu/nhược điểm, kế hoạch theo tuần và tiến độ thực hiện. Mô phỏng không phải cam kết trúng tuyển.",
    status: "partial",
    href: "/pronoia",
    secondaryHref: "/praxis",
    secondaryLabel: "Mở PRAXIS · hành động và đo lại",
  },
];

const supportStep: GuideStep = {
  number: "↗",
  name: "Học bổng có nguồn",
  role: "Học bổng có nguồn — phần bổ trợ, mở khi cần",
  input: "Thư viện học bổng có nguồn; GPA và tiếng Anh có thể lấy từ bảng điểm. Các thông tin về áp lực tài chính cần học sinh nhập.",
  output: "Điều kiện, chứng từ cần kiểm tra, liên kết nguồn chính thức và công cụ mô phỏng hỗ trợ. Checklist hiện chỉ giữ trong phiên trang.",
  status: "partial",
  href: "/atlas/scholarships",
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
        <div><span>CLA · HƯỚNG DẪN SỬ DỤNG</span><strong>Hướng dẫn tư vấn tuyển sinh &amp; hướng nghiệp</strong></div>
        <UserMenu />
      </header>

      <section className="cla-ops-guide-shell">
        <a className="cla-ops-back" href="/student">← Quay lại tổng quan</a>
        <section className="cla-ops-hero">
          <span>BẮT ĐẦU · DÀNH CHO HỌC SINH</span>
          <h1>Từ học bạ đến ngành học, trường đại học và kế hoạch tuyển sinh.</h1>
          <p>Cognitive Learn AI giúp bạn phân tích học lực từ học bạ, khám phá ngành nghề phù hợp với sở thích và năng lực, đối chiếu trường đại học cùng phương thức xét tuyển, sau đó mô phỏng các phương án học tập để xây dựng chiến lược hướng tới nguyện vọng. Học bổng và tài chính là phần bổ trợ; mọi thông tin tuyển sinh cần được đọc cùng năm áp dụng và nguồn chính thức.</p>
          <div className="cla-ops-hero-actions">
            <a href="/origo/profile" className="is-primary">Nhập hồ sơ học tập ↗</a>
            <a href="/atlas/recommendations">Khám phá ngành và trường ↗</a>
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
              <li>Nhấn lưu. Khi đã cập nhật hồ sơ, mở trang Phân tích năng lực để xem kết quả.</li>
            </ol>
            <a href="/origo/profile">Mở hồ sơ ↗</a>
          </article>
          <article className={isAdmin ? "is-admin" : ""}>
            <span className="cla-ops-kicker">NẾU CHƯA CÓ ĐỦ DỮ LIỆU</span>
            <h2>{isAdmin ? "Dùng hồ sơ minh họa" : "Khi chưa có đủ dữ liệu"}</h2>
            {isAdmin ? (
              <>
                <ol>
                  <li>Mở hồ sơ học tập trong phiên Admin.</li>
                  <li>Chọn “Nạp hồ sơ demo 3 năm”. Dữ liệu chỉ điền vào biểu mẫu, chưa tự lưu.</li>
                  <li>Kiểm tra nội dung rồi nhấn “Lưu hồ sơ học tập”.</li>
                  <li>Dữ liệu demo được lưu dưới chính tài khoản Admin, không giả làm học sinh thật.</li>
                </ol>
                <a href="/origo/profile?from=admin">Mở hồ sơ minh họa Admin ↗</a>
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
            <p>Không cần dùng phần học bổng và tài chính để hoàn thành hành trình chính. Mở phần này khi bạn muốn tìm cơ hội học bổng, kiểm tra điều kiện hoặc ước tính chi phí.</p>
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
          <div className="cla-ops-section-heading"><span>QUY TRÌNH TƯ VẤN</span><h2>Học bạ trở thành lựa chọn tuyển sinh như thế nào?</h2><p>CLA không nhảy thẳng từ một điểm số sang kết luận ngành học. Mỗi bước cần dữ liệu và căn cứ riêng.</p></div>
          <div className="cla-ops-flow-grid">
            <article><strong>01 · HỌC BẠ VÀ MỤC TIÊU</strong><p>Ghi nhận điểm số, môn học, nguyện vọng và thông tin bạn tự cung cấp. Không tự điền dữ liệu còn thiếu.</p></article>
            <i>→</i>
            <article><strong>02 · PHÂN TÍCH HỌC LỰC</strong><p>Đối soát học bạ, phân tích điểm mạnh và khoảng trống; giải thích chỉ báo cùng giới hạn.</p></article>
            <i>→</i>
            <article><strong>03 · NGÀNH, TRƯỜNG VÀ TUYỂN SINH</strong><p>Đối chiếu sở thích, năng lực, điều kiện và phương thức xét tuyển theo từng trường, từng năm.</p></article>
          </div>
          <div className="cla-ops-flow-grid is-second-row">
            <article><strong>04 · MÔ PHỎNG VÀ HÀNH ĐỘNG</strong><p>Thay đổi giả định học tập, so sánh kịch bản, chọn chiến lược và theo dõi tiến độ thực tế.</p></article>
            <article><strong>TRỢ LÝ CLA</strong><p>Chatbot nổi hỗ trợ hỏi đáp và hướng dẫn sử dụng ở mọi bước; không phải một chặng riêng.</p></article>
          </div>
          <p className="cla-ops-data-note">Lưu ý: Học bổng và tài chính là chức năng bổ trợ. Kết quả mỗi phân hệ phụ thuộc dữ liệu và nguồn thực tế hiện có; đường dẫn đến một chức năng không đồng nghĩa chức năng đó đã hoàn thiện toàn bộ.</p>
        </section>


        <section className="cla-ops-section cla-ops-data-provenance">
          <div className="cla-ops-section-heading">
            <span>MINH BẠCH DỮ LIỆU</span>
            <h2>Thông tin được lấy từ đâu và vì sao được sử dụng?</h2>
            <p>Mỗi loại dữ liệu có mục đích khác nhau. Dữ liệu tham khảo không được đánh đồng với dữ liệu cá nhân hay bằng chứng dự báo.</p>
          </div>
          <div className="cla-ops-flow-grid">
            <article><strong>01 · DỮ LIỆU CỦA BẠN</strong><p>Học bạ, môn học, mục tiêu ngành/trường và thông tin học tập do bạn nhập trong ORIGO. Dữ liệu này được dùng để phân tích hồ sơ cá nhân; bạn có thể để trống phần chưa có.</p></article>
            <article><strong>02 · DỮ LIỆU TUYỂN SINH</strong><p>Ưu tiên cổng tuyển sinh của Bộ GD&amp;ĐT, trang tuyển sinh chính thức của từng trường, đề án và thông báo điểm trúng tuyển. Mỗi thông tin cần gắn với trường, năm, phương thức và liên kết nguồn.</p></article>
            <article><strong>03 · DỮ LIỆU NGHIÊN CỨU</strong><p>Dữ liệu mô phỏng chỉ phục vụ kiểm thử kỹ thuật. Bộ dữ liệu quốc tế như UCI/OULAD chỉ có thể dùng làm tham chiếu phương pháp trong phạm vi giấy phép; không đại diện kết quả học sinh Việt Nam và không thay thế dữ liệu tuyển sinh chính thức.</p></article>
            <article><strong>04 · AI VÀ THUẬT TOÁN</strong><p>Các quy tắc và engine nội bộ tính chỉ báo, đối chiếu điều kiện và tạo kịch bản. Gemini hỗ trợ diễn giải hoặc trích xuất bản nháp; không phải nguồn xác nhận phương thức tuyển sinh.</p></article>
          </div>
          <p className="cla-ops-data-note">Danh mục tuyển sinh hiện là tập hợp nguồn đã chọn lọc, chưa bao phủ toàn bộ đại học Việt Nam và chưa tự đồng bộ trực tiếp theo thời gian thực. Nguồn mới phải được đối chiếu, ghi nhận năm và ngày kiểm tra trước khi đưa vào sử dụng. Nếu chưa có thông báo của năm mới, CLA phải ghi “chưa có dữ liệu xác minh”, không tự lấy phương thức năm trước làm phương thức năm nay.</p>
          <div className="cla-ops-step-links">
            <a href="/atlas/vietnam">Tra cứu phương thức theo năm ↗</a>
            <a href="/atlas/sources">Kiểm tra nguồn tuyển sinh ↗</a>
            <a href="/noesis/indices">Xem chỉ số và cách tính NOESIS ↗</a>
            <a href="/noesis/evidence">Xem tài liệu nghiên cứu và giới hạn ↗</a>
          </div>
        </section>

        <section className="cla-ops-section cla-ops-terminology">
          <div className="cla-ops-section-heading">
            <span>TỪ KHÓA CẦN HIỂU ĐÚNG</span>
            <h2>Một số thuật ngữ trong tư vấn tuyển sinh</h2>
          </div>
          <div className="cla-ops-flow-grid">
            <article><strong>PHƯƠNG THỨC XÉT TUYỂN</strong><p>Cách trường dùng kết quả thi, học bạ, bài thi đánh giá năng lực/tư duy, chứng chỉ hoặc diện tuyển thẳng để xét tuyển.</p></article>
            <article><strong>TỔ HỢP XÉT TUYỂN</strong><p>Nhóm môn hoặc thành phần điểm được trường quy định cho một ngành và một phương thức cụ thể.</p></article>
            <article><strong>ĐIỂM CHUẨN LỊCH SỬ</strong><p>Điểm trúng tuyển của năm đã công bố. Đây là dữ liệu tham khảo, không phải mức điểm chắc chắn của năm tiếp theo.</p></article>
            <article><strong>MỨC ĐỘ PHÙ HỢP</strong><p>Mức độ tương thích giữa hồ sơ, sở thích và điều kiện tuyển sinh đã biết; không đồng nghĩa với xác suất trúng tuyển.</p></article>
            <article><strong>MÔ PHỎNG</strong><p>Kết quả giả định khi thay đổi đầu vào hoặc kế hoạch học tập. Mô phỏng chỉ đúng trong phạm vi giả định và dữ liệu đã cung cấp.</p></article>
            <article><strong>SCI, MAS, CSL VÀ CRI</strong><p>Các chỉ báo tổng hợp/thay thế do CLA thiết kế. Phiên bản hiện tại chưa phải thang đo tâm lý đã chuẩn hóa hoặc kiểm định.</p></article>
          </div>
        </section>

        <section className="cla-ops-next-actions">
          <div>
            <span>{isAdmin ? "KIỂM THỬ QUẢN TRỊ" : "BƯỚC TIẾP THEO"}</span>
            <h2>{isAdmin ? "Kiểm thử bằng hồ sơ minh họa" : "Sẵn sàng bắt đầu hành trình?"}</h2>
            <p>{isAdmin
              ? "Admin có thể nạp preset demo trong Seed để kiểm tra giao diện. Dữ liệu này là synthetic, chỉ phục vụ kiểm thử và không được dùng làm bằng chứng nghiên cứu."
              : "Tạo hồ sơ bằng thông tin bạn đang có, lưu lại rồi mở phần Phân tích năng lực để xem kết quả. Bạn có thể bổ sung dữ liệu còn thiếu sau; CLA sẽ không tự tạo điểm thay bạn."}</p>
          </div>
          <a href={isAdmin ? "/origo/profile?from=admin" : "/origo/profile"}>{isAdmin ? "Mở preset demo" : "Tạo hồ sơ của tôi"} ↗</a>
        </section>
        <p className="cla-ops-assistant-note">Cần trợ giúp? Mở chatbot nổi ở góc màn hình để hỏi về cách sử dụng CLA hoặc chuyển đến đúng phân hệ.</p>
      </section>
    </main>
  );
}
