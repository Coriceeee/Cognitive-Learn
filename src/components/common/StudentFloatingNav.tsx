import { useEffect, useState } from "react";
import appLogo from "../../assets/logo cla.webp";

export default function StudentFloatingNav({ href }: { href: string }) {
  const [visible, setVisible] = useState(false);
  const url = new URL(href, window.location.origin);
  const path = url.pathname;
  const isPreview = url.searchParams.get("from") === "admin";
  useEffect(() => {
    const update = () => setVisible(window.scrollY > 120);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [href]);

  if (!visible || isPreview) return null;
  const profileActive = /^\/(?:origo(?:\/profile)?|student\/profile)\/?$/.test(path);
  return (
    <nav className="cla-student-scroll-nav" aria-label="Điều hướng nhanh khi cuộn">
      <a className="cla-student-scroll-logo" href="/student" aria-label="Về tổng quan">
        <img src={appLogo} alt="Cognitive Learn AI" />
      </a>
      <div className="cla-student-scroll-links">
        <a href="/student" aria-current={path === "/student" ? "page" : undefined}>Tổng quan</a>
        <a href="/student/profile" aria-current={profileActive ? "page" : undefined}>Hồ sơ của tôi</a>
      </div>
    </nav>
  );
}
