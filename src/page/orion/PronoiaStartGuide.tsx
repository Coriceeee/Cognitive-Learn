type Step = {
  number: string;
  title: string;
  description: string;
  outcome: string;
  action: string;
  href: string;
};

export default function PronoiaStartGuide({
  inputHref,
  scenariosHref,
  commitHref,
}: {
  inputHref: string;
  scenariosHref: string;
  commitHref: string;
}) {
  const steps: Step[] = [
    {
      number: "01",
      title: "Đặt mục tiêu",
      description: "Chọn ngành bạn đang hướng tới, số tuần còn lại và điểm mục tiêu. Điểm hiện tại được gợi ý từ ORIGO khi học bạ đã xác minh; hãy kiểm tra trước khi dùng.",
      outcome: "Một mục tiêu và bộ dữ liệu đầu vào có thể rà soát.",
      action: "Nhập mục tiêu",
      href: inputHref,
    },
    {
      number: "02",
      title: "So sánh ba cách học",
      description: "Xem phương án cân bằng, tập trung và bứt phá. Cân nhắc số giờ mỗi tuần, mức áp lực và mức tăng điểm giả định.",
      outcome: "Bảng so sánh để bạn nhìn rõ ưu điểm và đánh đổi của từng phương án.",
      action: "So sánh phương án",
      href: scenariosHref,
    },
    {
      number: "03",
      title: "Chọn kế hoạch và theo dõi",
      description: "Chọn phương án phù hợp với điều kiện thực tế rồi chốt chu kỳ. Sau đó, ghi nhận việc đã làm tại PRAXIS.",
      outcome: "Một chu kỳ hành động có mốc theo dõi và rà soát lại.",
      action: "Chọn và chốt phương án",
      href: commitHref,
    },
  ];

  return (
    <section className="cla-pronoia-start" aria-labelledby="cla-pronoia-start-title">
      <header className="cla-pronoia-start__header">
        <span>PRONOIA · BẮT ĐẦU TỪ MỤC TIÊU CỦA BẠN</span>
        <h2 id="cla-pronoia-start-title">Từ điều bạn muốn đạt đến kế hoạch có thể thực hiện</h2>
        <p>Không cần hiểu thuật ngữ mô phỏng. Hãy đi theo ba bước dưới đây; bạn chọn phương án cuối cùng, CLA chỉ giúp bạn nhìn rõ các lựa chọn.</p>
      </header>
      <ol className="cla-pronoia-start__steps">
        {steps.map((step) => (
          <li key={step.number} className="cla-pronoia-start__step">
            <span className="cla-pronoia-start__number">{step.number}</span>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
            <div className="cla-pronoia-start__outcome">
              <span>BẠN NHẬN ĐƯỢC</span>
              <strong>{step.outcome}</strong>
            </div>
            <a href={step.href}>{step.action}<span aria-hidden="true">↗</span></a>
          </li>
        ))}
      </ol>
      <p className="cla-pronoia-start__note">
        Mức tăng điểm và điểm khả thi là kết quả mô phỏng theo giả định, không phải cam kết, dự báo điểm chắc chắn hoặc xác suất trúng tuyển.
        Khi đã chốt kế hoạch, bạn có thể <a href="/praxis/checkin">ghi nhận tiến độ tại PRAXIS</a>.
      </p>
    </section>
  );
}
