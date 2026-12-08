import appLogo from "../../../assets/logo cla.webp";
import UserMenu from "../../../components/common/UserMenu";
type StudentHeaderProps={isAdminPreview:boolean};
export default function StudentHeader({isAdminPreview}:StudentHeaderProps){
 return <div className="student-floating-header"><div className="student-floating-left">
  <a className="student-home-logo" href={isAdminPreview?"/student?from=admin":"/student"} aria-label="Về tổng quan"><img src={appLogo} alt="Cognitive Learn AI"/></a>
  {!isAdminPreview?<nav className="cla-student-header-nav" aria-label="Điều hướng chính"><a href="/student">Tổng quan</a><a href="/student/profile">Hồ sơ của tôi</a><a href="/about">About</a><a href="/contact">Contact</a></nav>:<span className="cla-student-preview-label">CHẾ ĐỘ XEM MINH HỌA</span>}
 </div><UserMenu compact/></div>;
}
