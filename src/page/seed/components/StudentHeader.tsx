import appLogo from "../../../assets/logo cla.webp";
import UserMenu from "../../../components/common/UserMenu";
type StudentHeaderProps = { isAdminPreview: boolean };
export default function StudentHeader({ isAdminPreview }: StudentHeaderProps) {
  return (
    <header className="student-floating-header cla-default-student-header" aria-label="Thanh điều hướng mặc định">
      <div className="student-floating-left">
        <a className="student-home-logo" href={isAdminPreview ? "/student?from=admin" : "/student"} aria-label="Về tổng quan">
          <img src={appLogo} alt="Cognitive Learn AI" />
        </a>
        {isAdminPreview && <span className="cla-student-preview-label">CHẾ ĐỘ XEM MINH HỌA</span>}
      </div>
      <UserMenu />
    </header>
  );
}
