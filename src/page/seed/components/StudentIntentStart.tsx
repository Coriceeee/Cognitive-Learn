type StudentIntentStartProps = {
  analysisHref: string;
  analysisAction: string;
  analysisDescription: string;
};

/** Shortcuts based on what a student needs, not internal module names. */
export default function StudentIntentStart({
  analysisHref,
  analysisAction,
  analysisDescription,
}: StudentIntentStartProps) {
  return (
    <section className="cla-student-intent-start" aria-labelledby="cla-student-intent-title">
      <header className="cla-student-intent-start__header">
        <div>
          <span>CHỌN THEO NHU CẦU</span>
          <h2 id="cla-student-intent-title">Bạn muốn bắt đầu từ đâu?</h2>
          <p>Chọn việc gần nhất với bạn. Bạn có thể khám phá trước khi nhập đủ học bạ.</p>
        </div>
      </header>

      <div className="cla-student-intent-start__grid">
        <a className="cla-student-intent-card" data-intent="explore" href="/atlas/recommendations">
          <span className="cla-student-intent-card__number" aria-hidden="true">01</span>
          <span className="cla-student-intent-card__copy">
            <small>CHƯA BIẾT CHỌN NGÀNH</small>
            <strong>Khám phá ngành nghề</strong>
            <span>Bắt đầu từ sở thích, môn học và điều bạn quan tâm.</span>
            <b>Khám phá ngành <i aria-hidden="true">↗</i></b>
          </span>
        </a>

        <article className="cla-student-intent-card" data-intent="admissions">
          <span className="cla-student-intent-card__number" aria-hidden="true">02</span>
          <span className="cla-student-intent-card__copy">
            <small>ĐÃ CÓ HƯỚNG QUAN TÂM</small>
            <strong>Kiểm tra trường và tuyển sinh</strong>
            <span>Đối chiếu ngành, phương thức, năm áp dụng và nguồn chính thức.</span>
            <span className="cla-student-intent-card__links">
              <a href="/atlas/vietnam">Tuyển sinh Việt Nam <i aria-hidden="true">↗</i></a>
              <a href="/atlas/study-abroad">Du học quốc tế <i aria-hidden="true">↗</i></a>
            </span>
          </span>
        </article>

        <a className="cla-student-intent-card" data-intent="learning" href={analysisHref}>
          <span className="cla-student-intent-card__number" aria-hidden="true">03</span>
          <span className="cla-student-intent-card__copy">
            <small>MUỐN HIỂU HỌC LỰC</small>
            <strong>Phân tích điểm mạnh và khoảng trống</strong>
            <span>{analysisDescription}</span>
            <b>{analysisAction} <i aria-hidden="true">↗</i></b>
          </span>
        </a>
      </div>

      <p className="cla-student-intent-start__note">
        Chưa đủ học bạ vẫn có thể khám phá ngành và trường. Phân tích chỉ mở khi dữ liệu đáp ứng điều kiện xác minh.
      </p>
    </section>
  );
}
