/** CP46 — accessible, chart-like route diagram; no faux scores or hidden destinations. */
import { useState } from "react";
import seedLogo from "../../../assets/modules/seed-profile.png";
import lumenLogo from "../../../assets/modules/lumen-intelligence.png";
import atlasLogo from "../../../assets/modules/atlas-admission.png";
import orionLogo from "../../../assets/modules/orion-strategy.png";
import pulseLogo from "../../../assets/modules/pulse-monitor.png";
import havenLogo from "../../../assets/modules/haven-support.png";

type Link = {
  code: string;
  short: string;
  phase: string;
  title: string;
  description: string;
  href: string;
  icon: string;
  x: number;
  y: number;
};

const links: Link[] = [
  { code:"SEED",icon:seedLogo,short:"Bản sắc học tập",phase:"BƯỚC 1 · HỒ SƠ",title:"Hồ sơ học tập",description:"Bước 1/5 · Nhập thông tin, học bạ, môn lựa chọn và mục tiêu. Đây là dữ liệu đầu vào cho các bước tiếp theo.",href:"/student/profile",x:16,y:26 },
  { code:"LUMEN",icon:lumenLogo,short:"Dấu vân tay trí tuệ",phase:"BƯỚC 2 · PHÂN TÍCH",title:"Phân tích năng lực",description:"Bước 2/5 · Xem các chỉ số thử nghiệm, điểm mạnh, khoảng trống và dự báo khi dữ liệu đáp ứng điều kiện.",href:"/lumen",x:49,y:18 },
  { code:"ATLAS",icon:atlasLogo,short:"Bản đồ tương lai",phase:"BƯỚC 3 · ĐỊNH HƯỚNG",title:"Ngành, trường & tuyển sinh",description:"Bước 3/5 · Khám phá ngành, trường, tổ hợp và phương thức theo nguồn tuyển sinh hiện có; kiểm tra năm và nguồn trước khi quyết định.",href:"/atlas",x:81,y:30 },
  { code:"ORION",icon:orionLogo,short:"Kiến trúc tương lai",phase:"BƯỚC 4 · LẬP KẾ HOẠCH",title:"Lập kế hoạch đạt mục tiêu",description:"Bước 4/5 · Đặt mục tiêu điểm, so sánh các chiến lược và xác định việc cần làm theo tuần.",href:"/orion",x:81,y:73 },
  { code:"PULSE",icon:pulseLogo,short:"Đường cong tiến hóa",phase:"BƯỚC 5 · THEO DÕI",title:"Theo dõi tiến độ",description:"Bước 5/5 · Ghi nhận check-in, xem tiến độ và xác định điều cần điều chỉnh. Kết quả phụ thuộc dữ liệu đã cập nhật.",href:"/pulse",x:49,y:84 },
  { code:"HAVEN",icon:havenLogo,short:"Hành trang thế giới",phase:"BỔ TRỢ · KHI CẦN",title:"Học bổng & tài chính",description:"Không bắt buộc trong hành trình chính · Mở khi bạn cần tìm hiểu học bổng, chi phí và điều kiện chuẩn bị.",href:"/haven",x:17,y:72 },
];

const quickLinks = [
  { label:"Tìm nhanh chức năng", href:"/student/modules" },
  { label:"Hướng dẫn sử dụng", href:"/student/guide" },
  { label:"Nhắc học hằng ngày (tùy chọn)", href:"/student/companion" },
];

export default function LearningCircuit({ profilePath }: { profilePath: string }) {
  // Start first-time students at SEED; every other module remains directly accessible.
  // Hover and keyboard focus update the information panel; activating a node opens that module.
  const [active, setActive] = useState(0);
  const selected = links[active] ?? links[0];
  const selectedHref = selected.code === "SEED" ? profilePath : selected.href;

  return <>
    <section className="cla-circuit" aria-labelledby="cla-circuit-title">
      <div className="cla-circuit-heading">
        <div>
          <span className="cla-circuit-eyebrow">COGNITIVE LEARN / LEARNING NETWORK</span>
          <h2 id="cla-circuit-title">5 bước chính. 1 không gian bổ trợ.</h2>
          <p>Lần đầu sử dụng, hãy đi theo thứ tự SEED → LUMEN → ATLAS → ORION → PULSE. HAVEN dùng khi bạn cần tìm học bổng hoặc tính chi phí. Trợ lý chat nổi có thể hỗ trợ ở mọi bước.</p>
        </div>
        <div className="cla-circuit-counter" aria-label="Sáu phân hệ đã kết nối">
          <span>06</span><small>5 BƯỚC + 1 BỔ TRỢ</small>
        </div>
      </div>

      <div className="cla-circuit-stage">
        <div className="cla-circuit-map" aria-label="Sơ đồ 5 bước chính và 1 không gian bổ trợ">
          <svg className="cla-circuit-wires" viewBox="0 0 840 500" preserveAspectRatio="none" aria-hidden="true">
            <defs><linearGradient id="claRouteInk" x1="0" x2="1"><stop offset="0" stopColor="#74B8FF"/><stop offset=".54" stopColor="#67D3E8"/><stop offset="1" stopColor="#A998FF"/></linearGradient></defs>
            {[100,210,320,430,540,650,760].map(x=><line key={`x-${x}`} x1={x} x2={x} y1="12" y2="488" stroke="#D9E3F2" strokeWidth=".8" strokeDasharray="2 11"/>)}
            {[85,170,255,340,425].map(y=><line key={`y-${y}`} x1="12" x2="828" y1={y} y2={y} stroke="#D9E3F2" strokeWidth=".8" strokeDasharray="2 11"/>)}
            <path d="M134 130 C217 63 301 64 412 90 C513 58 607 70 680 150 C739 217 740 300 680 365 C598 431 520 439 412 420 C298 460 212 423 142 360 C85 289 91 201 134 130Z" fill="none" stroke="#DBE6F2" strokeWidth="17" strokeLinecap="round" opacity=".4"/>
            <path d="M134 130 C217 63 301 64 412 90 C513 58 607 70 680 150 C739 217 740 300 680 365 C598 431 520 439 412 420 C298 460 212 423 142 360 C85 289 91 201 134 130Z" fill="none" stroke="url(#claRouteInk)" strokeWidth="2.6" strokeLinecap="round"/>
            <circle cx="415" cy="255" r="88" fill="none" stroke="#D8E5F2" strokeWidth="1" strokeDasharray="3 8"/>
            <circle cx="415" cy="255" r="60" fill="#F4F8FE" stroke="#DEE9F5"/>
            <text x="415" y="246" textAnchor="middle" fill="#143959" fontSize="29" fontWeight="700" letterSpacing="-2">CLA</text>
            <text x="415" y="266" textAnchor="middle" fill="#57718E" fontSize="9" letterSpacing="2">5 BƯỚC CHÍNH</text>
          </svg>

          {links.map((item,i)=><a
            key={item.code}
            className={`cla-circuit-node${active===i?" is-current":""}${item.code==="HAVEN"?" is-support":""}`}
            href={item.code==="SEED"?profilePath:item.href}
            data-module={item.code.toLowerCase()}
            style={{left:`${item.x}%`,top:`${item.y}%`} as React.CSSProperties}
            onMouseEnter={()=>setActive(i)}
            onFocus={()=>setActive(i)}
            aria-label={`${item.code}: ${item.title}. Mở phân hệ`}
          >
            <span className="cla-circuit-node-logo"><img src={item.icon} alt="" aria-hidden="true"/></span>
            <strong>{item.code}</strong>
            <small className="cla-circuit-node-name">{item.title}{item.code==="HAVEN" ? " · TÙY CHỌN" : ""}</small>
          </a>)}
        </div>

        <aside className="cla-circuit-detail" data-module={selected.code.toLowerCase()} aria-label="Thông tin phân hệ đang chọn" aria-live="polite">
          <div className="cla-circuit-detail-top">
            <span>{selected.code==="HAVEN" ? "KHÔNG GIAN BỔ TRỢ" : "BƯỚC TRONG HÀNH TRÌNH"}</span>
            <span>{selected.code==="HAVEN" ? "TÙY CHỌN" : `${String(active+1).padStart(2,"0")} / 05`}</span>
          </div>
          <div className="cla-circuit-detail-core">
            <div className="cla-circuit-detail-identity">
              <img src={selected.icon} alt="" aria-hidden="true"/>
              <span className="cla-circuit-phase">{selected.phase}</span>
            </div>
            <h3>{selected.title}</h3>
            <p>{selected.description}</p>
          </div>
          <div className="cla-circuit-detail-links">
            <a href={selectedHref}>MỞ {selected.code}<span aria-hidden="true">↗</span></a>
            <small>{selected.code==="HAVEN" ? "Bạn có thể bỏ qua HAVEN nếu chưa cần tìm học bổng hoặc tính chi phí." : "Chọn bước để xem nhiệm vụ, dữ liệu cần có và kết quả nhận được."}</small>
          </div>
        </aside>
      </div>

      <div className="cla-circuit-mobile" aria-label="Năm bước chính và không gian bổ trợ">
        {links.map(item=><a href={item.code==="SEED"?profilePath:item.href} key={item.code} data-module={item.code.toLowerCase()} className={item.code==="HAVEN" ? "is-support" : undefined}>
          <span className="cla-circuit-mobile-logo"><img src={item.icon} alt="" aria-hidden="true"/></span>
          <span className="cla-circuit-mobile-copy"><small>{item.code} / {item.short}{item.code==="HAVEN" ? " · TÙY CHỌN" : ""}</small><strong>{item.title}</strong><span>{item.description}</span></span>
          <span aria-hidden="true" className="cla-circuit-mobile-arrow">↗</span>
        </a>)}
      </div>
      <div className="cla-circuit-foot">
        <span>HÀNH TRÌNH CHÍNH · 5 BƯỚC</span>
        <span>HAVEN là bổ trợ; chatbot nổi hỗ trợ xuyên suốt · Không mô phỏng kết quả cá nhân</span>
      </div>
    </section>

    <nav className="student-dash-extra-links" aria-label="Lối tắt dành cho học sinh">
      {quickLinks.map(item=><a href={item.href} key={item.href}>{item.label}<span aria-hidden="true">↗</span></a>)}
    </nav>
  </>;
}
