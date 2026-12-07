/**
 * CP67: predictable SPA page transitions for keyboard, screen reader and
 * filter-heavy student workspaces. Pure functions to keep behavior testable
 * without React, Firebase, or a browser. This is presentation only.
 */
export type RouteChangeKind = 'push' | 'replace' | 'pop';
export type RouteScroll = 'preserve' | 'top' | 'anchor';
export type RouteExperience = {
  scroll: RouteScroll;
  anchor: string | null;
  focusContent: boolean;
};

const routeTitles: Readonly<Record<string, string>> = {
  '/': 'Đăng nhập',
  '/about': 'Giới thiệu',
  '/contact': 'Liên hệ',
  '/student': 'Tổng quan học sinh · Seed',
  '/student/exams': 'Lịch thi · Seed',
  '/student/profile': 'Hồ sơ và mục tiêu · Seed',
  '/student/transcript': 'Bảng điểm và GPA · Seed',
  '/student/consent': 'Quyền riêng tư dữ liệu · Seed',
  '/student/modules': 'Sáu phân hệ học sinh',
  '/student/guide': 'Hướng dẫn sử dụng',
  '/student/storage': 'Trạng thái đồng bộ · Seed',
  '/origo': 'Hồ sơ học tập',
  '/origo/profile': 'Thông tin và mục tiêu',
  '/origo/transcript': 'Học bạ và điểm số',
  '/origo/data': 'Tình trạng đồng bộ',
  '/noesis': 'Phân tích năng lực · NOESIS',
  '/noesis/indices': 'Bảy chỉ báo học tập · NOESIS',
  '/noesis/state': 'Tín hiệu hiện tại · NOESIS',
  '/noesis/history': 'Diễn biến theo thời gian · NOESIS',
  '/noesis/insights': 'Điểm mạnh và khoảng trống · NOESIS',
  '/noesis/assistant': 'Giải thích kết quả · NOESIS',
  '/noesis/forecast': 'Kịch bản học tập · NOESIS',
  '/noesis/advanced': 'Dự báo học tập · NOESIS',
  '/noesis/roadmap': 'Lộ trình rà soát · NOESIS',
  '/noesis/evidence': 'Bằng chứng và giới hạn · NOESIS',
  '/student/companion': 'Nhật ký học tập · Seed',
  '/lumen': 'Tổng quan · Lumen',
  '/lumen/indices': 'Chỉ số nhận thức thử nghiệm · Lumen',
  '/lumen/history': 'Lịch sử phép đo · Lumen',
  '/lumen/insights': 'Diễn giải kết quả · Lumen',
  '/lumen/assistant': 'Trợ lý diễn giải · Lumen',
  '/lumen/state': 'Trạng thái dữ liệu · Lumen',
  '/lumen/roadmap': 'Hành động tiếp theo · Lumen',
  '/lumen/evidence': 'Bằng chứng phép đo · Lumen',
  '/lumen/advanced': 'Thông tin mở rộng · Lumen',
  '/atlas': 'Tổng quan · ATLAS',
  '/atlas/scholarships': 'Học bổng có nguồn · ATLAS',
  '/atlas/vietnam': 'Tuyển sinh Việt Nam · Atlas',
  '/atlas/joint': 'Liên kết quốc tế · Atlas',
  '/atlas/recommendations': 'Gợi ý ngành và trường · Atlas',
  '/atlas/sources': 'Nguồn tuyển sinh · Atlas',
  '/atlas/subjects': 'Tổ hợp xét tuyển · Atlas',
  '/atlas/compare': 'So sánh trường và ngành · Atlas',
  '/atlas/library': 'Thư viện dữ liệu · Atlas',
  '/pronoia': 'Phòng thí nghiệm quyết định · PRONOIA',
  '/pronoia/inputs': 'Mục tiêu và giả định · PRONOIA',
  '/pronoia/scenarios': 'So sánh phương án · PRONOIA',
  '/pronoia/roadmap': 'Lộ trình hành động · PRONOIA',
  '/pronoia/finance': 'Kịch bản tài chính · PRONOIA',
  '/evidentia': 'Hộ chiếu quyết định · EVIDENTIA',
  '/praxis': 'Hành động và thích ứng · PRAXIS',
  '/praxis/progress': 'Tiến độ của tôi · PRAXIS',
  '/praxis/reports': 'Tổng kết tiến độ · PRAXIS',
  '/praxis/actions': 'Việc nên làm tiếp · PRAXIS',
  '/praxis/inputs': 'Tín hiệu tiến độ · PRAXIS',
  '/praxis/checkin': 'Check-in và đo lại · PRAXIS',
  '/praxis/audit': 'Kiểm tra liên thông · PRAXIS',
  '/orion': 'Tổng quan · Orion (đường dẫn cũ)',
  '/orion/inputs': 'Dữ liệu và mục tiêu · Orion',
  '/orion/scenarios': 'Kịch bản học tập · Orion',
  '/orion/roadmap': 'Lộ trình học tập · Orion',
  '/pulse': 'Tổng quan · Pulse',
  '/pulse/progress': 'Theo dõi tiến độ · Pulse',
  '/pulse/reports': 'Báo cáo học tập · Pulse',
  '/pulse/actions': 'Hành động tiếp theo · Pulse',
  '/pulse/inputs': 'Dữ liệu tiến độ · Pulse',
  '/pulse/checkin': 'Check-in học tập · Pulse',
  '/pulse/audit': 'Kiểm tra liên thông · Pulse',
  '/haven': 'Tổng quan · Haven',
  '/haven/scholarships': 'Học bổng · ATLAS',
  '/haven/finance': 'Ngân sách · Haven',
  '/haven/plan': 'Kế hoạch hỗ trợ · Haven',
  '/admin': 'Bảng điều hành · Nexus',
  '/admin/diagnostics': 'Chẩn đoán hệ thống · Nexus',
  '/admin/audit': 'Kiểm toán hệ thống · Nexus',
};

export function getRouteDisplayTitle(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (routeTitles[path]) return routeTitles[path];
  if (path === '/atlas/study-abroad' || path.startsWith('/atlas/study-abroad/') || path === '/study-abroad' || path === '/haven/study-abroad') return 'Du học quốc tế · Atlas';
  return 'Không tìm thấy trang';
}

/** Invalid percent escapes are ignored instead of crashing the SPA. */
export function getSafeFragment(hash: string): string | null {
  if (!hash.startsWith('#') || hash.length < 2) return null;
  try { return decodeURIComponent(hash.slice(1)); }
  catch { return null; }
}

export function planRouteExperience(
  previousHref: string | null,
  nextHref: string,
  kind: RouteChangeKind,
): RouteExperience {
  const preserve: RouteExperience = { scroll: 'preserve', anchor: null, focusContent: false };
  if (!previousHref) return preserve;
  const base = 'https://cla.local';
  const previous = new URL(previousHref, base);
  const next = new URL(nextHref, base);
  // A query-only update is a filter/selection, NOT a new page. Never reset
  // focus/scroll or students lose their place midway through a long form.
  if (previous.pathname === next.pathname) {
    if (previous.hash !== next.hash && next.hash) {
      const anchor = getSafeFragment(next.hash);
      return anchor ? {scroll:'anchor', anchor, focusContent:false} : preserve;
    }
    return preserve;
  }
  // On Back/Forward, the browser is responsible for restoring the position.
  // But the keyboard focus may still be on a link that no longer exists.
  // Focus the new content with preventScroll, preserving history restoration.
  // An explicit URL fragment takes precedence over the historic scroll point.
  const anchor = getSafeFragment(next.hash);
  if (kind === 'pop') return {
    scroll: anchor ? 'anchor' : 'preserve', anchor, focusContent: true,
  };
  // A new route reached via click/imperative navigation starts at the top.
  return { scroll: anchor ? 'anchor' : 'top', anchor, focusContent: true };
}
