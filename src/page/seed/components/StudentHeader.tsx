import appLogo from "../../../assets/logo cla.png";
import UserMenu from "../../../components/common/UserMenu";

type StudentHeaderProps = {
  isAdminPreview: boolean;
};

export default function StudentHeader({ isAdminPreview }: StudentHeaderProps) {
  return (
    <div className="student-floating-header">
      <div className="student-floating-left">
        <a className="student-home-logo"
          href={isAdminPreview ? "/student?from=admin" : "/student"}
          aria-label="Về trang học sinh">
          <img src={appLogo} alt="Cognitive Learn AI" />
        </a>
        {!isAdminPreview ? (
          <nav className="cla-student-header-nav" aria-label="Điều hướng học sinh">
            <a href="/student#cla-student-journey">Hành trình</a>
            <a href="/student/guide">Cách sử dụng</a>
            <a href="/student/consent">Quyền dữ liệu</a>
          </nav>
        ) : (
          <span className="cla-student-preview-label">CHẾ ĐỘ XEM MINH HỌA</span>
        )}
        {!isAdminPreview && <a href="/student/companion" className="cla-consent-nav-link">Đồng hành mỗi ngày</a>}
      </div>
      <UserMenu />
    </div>
  );
}
