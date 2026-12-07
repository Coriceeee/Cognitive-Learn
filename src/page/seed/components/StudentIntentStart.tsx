type StudentIntentStartProps = {
  analysisHref: string;
  analysisAction: string;
  analysisDescription: string;
};

/**
 * A student-facing entry point organized around real needs, not internal
 * module names. Each card links to an existing, verified workspace.
 */
export default function StudentIntentStart({
  analysisHref,
  analysisAction,
  analysisDescription,
}: StudentIntentStartProps) {
  return (
    <section
      className="cla-student-intent-start"
      id="cla-student-intents"
      aria-labelledby="cla-student-intent-title"
    >
      <header className="cla-student-intent-start__header">
        <div>
          <span>CHỌN THEO NHU CẦU</span>
          <h2 id="cla-student-intent-title">Bạn đang cần CLA giúp điều gì?</h2>
          <p>Chọn điều gần với bạn nhất. Bạn không cần biết tên các phân hệ để bắt đầu.</p>
        </div>
        <span className="cla-student-intent-start__count">03 CÁCH BẮT ĐẦU</span>
      </header>

      <div className="cla-student-intent-start__grid">
        <a className="cla-student-intent-card" data-intent="explore"
          href="/atlas/recommendations#atlas-personalized-discovery">
          <span className="cla-student-intent-card__number" aria-hidden="true">01</span>
          <span className="cla-student-intent-card__copy">
            <small>CHƯA CÓ NGÀNH MỤC TIÊU</small>
            <strong>Em chưa biết mình hợp ngành nào</strong>
            <span>Khám phá nhóm ngành từ sở thích và môn học. Kết quả giúp mở rộng hướng tìm hiểu, không thay bạn kết luận nghề nghiệp.</span>
            <b>Khám phá ngành nghề <i aria-hidden="true">↗</i></b>
          </span>
        </a>

        <a className="cla-student-intent-card" data-intent="admission"
          href="/atlas/vietnam#atlas-official-admissions">
          <span className="cla-student-intent-card__number" aria-hidden="true">02</span>
          <span className="cla-student-intent-card__copy">
            <small>ĐÃ CÓ NGÀNH HOẶC TRƯỜNG QUAN TÂM</small>
            <strong>Em muốn kiểm tra lựa chọn tuyển sinh</strong>
            <span>Tra cứu lĩnh vực, trường, năm và phương thức; mở thông báo chính thức để kiểm tra điều kiện cụ thể.</span>
            <b>Tra cứu trường và tuyển sinh <i aria-hidden="true">↗</i></b>
          </span>
        </a>

        <a className="cla-student-intent-card" data-intent="learning"
          href={analysisHref}>
          <span className="cla-student-intent-card__number" aria-hidden="true">03</span>
          <span className="cla-student-intent-card__copy">
            <small>MUỐN HIỂU KẾT QUẢ HỌC TẬP</small>
            <strong>Em muốn biết điểm mạnh và điều cần cải thiện</strong>
            <span>{analysisDescription}</span>
            <b>{analysisAction} <i aria-hidden="true">↗</i></b>
          </span>
        </a>
      </div>

      <p className="cla-student-intent-start__note">
        Chưa có đủ học bạ vẫn có thể khám phá sở thích và ngành học. Điểm còn thiếu không bị tự chuyển thành 0; phân tích chỉ sử dụng dữ liệu đáp ứng điều kiện.
      </p>
    </section>
  );
}
