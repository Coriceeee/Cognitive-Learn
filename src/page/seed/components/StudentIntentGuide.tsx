type Intent = {
  number: string;
  id: "explore" | "admissions" | "plan";
  title: string;
  description: string;
  action: string;
  href: string;
};

const intents: Intent[] = [
  { number: "01", id: "explore", title: "Bạn chưa biết chọn ngành", description: "Bắt đầu từ sở thích, nhóm hoạt động và môn học bạn quan tâm để tìm các ngành cần tìm hiểu.", action: "Khám phá ngành", href: "/atlas/recommendations" },
  { number: "02", id: "admissions", title: "Bạn đã có ngành hoặc trường mục tiêu", description: "Kiểm tra ngành, tổ hợp, phương thức và thông tin tuyển sinh theo năm, kèm nguồn đối chiếu.", action: "Tra cứu tuyển sinh", href: "/atlas/vietnam" },
  { number: "03", id: "plan", title: "Bạn muốn biến mục tiêu thành kế hoạch", description: "So sánh các kịch bản học tập, thời gian và mục tiêu trước khi chọn cách thực hiện.", action: "Lập kế hoạch", href: "/pronoia" },
];

export default function StudentIntentGuide() {
  return (
    <section className="cla-student-intent" id="cla-student-intents" aria-labelledby="cla-student-intent-title">
      <header className="cla-student-intent__header">
        <span>KHÔNG CẦN NHỚ TÊN PHÂN HỆ</span>
        <h2 id="cla-student-intent-title">Bạn đang cần CLA giúp điều gì?</h2>
        <p>Chọn tình huống gần với bạn nhất. Mỗi lựa chọn sẽ mở đúng công việc cần làm; bạn có thể quay lại các phần khác bất cứ lúc nào.</p>
      </header>
      <div className="cla-student-intent__grid">
        {intents.map((intent) => (
          <a className="cla-student-intent-card" data-intent={intent.id} href={intent.href} key={intent.id}>
            <span className="cla-student-intent-card__number">{intent.number}</span>
            <h3>{intent.title}</h3>
            <p>{intent.description}</p>
            <span className="cla-student-intent-card__action">{intent.action}<span aria-hidden="true">↗</span></span>
          </a>
        ))}
      </div>
      <p className="cla-student-intent__note">Chưa có học bạ? Bạn vẫn có thể khám phá ngành và tra cứu tuyển sinh. Phân tích năng lực chỉ mở khi dữ liệu học tập đáp ứng điều kiện.</p>
    </section>
  );
}
