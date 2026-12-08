/** Canonical deep links for module workspaces. Legacy hash bookmarks remain usable.
 * This is presentation routing only; AccessGate still authorizes the canonical route.
 */
export const legacyModuleAnchors: Readonly<Record<string,string>> = {
  '/student#cla-exam-reminders':'/student/exams',
  '/lumen#lumen-indices':'/noesis/indices', '/lumen#lumen-growth':'/noesis/history',
  '/lumen#lumen-insights':'/noesis/insights', '/lumen#lumen-gemini':'/noesis/assistant',
  '/lumen#cla-closed-loop':'/noesis/evidence', '/lumen#cla-decision-evidence-studio':'/noesis/evidence',
  '/atlas#atlas-official-admissions':'/atlas/vietnam', '/atlas#atlas-public-source-search':'/atlas/sources',
  '/atlas#atlas-personalized-discovery':'/atlas/recommendations', '/atlas#atlas-decision-comparison':'/atlas/compare',
  '/atlas#atlas-joint-programs':'/atlas/joint', '/atlas#atlas-engine':'/atlas/subjects',
  '/atlas/recommendations#atlas-engine':'/atlas/subjects', '/atlas#atlas-source-registry':'/atlas/sources',
  '/atlas#atlas-programs':'/atlas/library', '/atlas#atlas-gemini-reader':'/atlas/library',
  '/orion#orion-input':'/orion/inputs', '/orion#orion-scenarios':'/orion/scenarios',
  '/orion#orion-roadmap':'/orion/roadmap', '/orion#cla-closed-loop':'/orion/scenarios',
  '/pronoia#pronoia-input':'/pronoia/inputs', '/pronoia#pronoia-scenarios':'/pronoia/scenarios',
  '/pronoia#pronoia-roadmap':'/pronoia/roadmap', '/pronoia#pronoia-finance':'/pronoia/finance',
  '/pronoia#cla-closed-loop':'/pronoia/scenarios',
  '/pulse#pulse-input':'/pulse/inputs', '/pulse#pulse-risk':'/pulse/progress',
  '/pulse#pulse-report':'/pulse/reports', '/pulse#pulse-actions':'/pulse/actions',
  '/pulse#pulse-pipeline':'/pulse/audit', '/pulse#cla-closed-loop':'/pulse/checkin',
  '/praxis#pulse-input':'/praxis/inputs', '/praxis#pulse-risk':'/praxis/progress',
  '/praxis#pulse-report':'/praxis/reports', '/praxis#pulse-actions':'/praxis/actions',
  '/praxis#audit':'/praxis/audit', '/praxis#cla-closed-loop':'/praxis/checkin',
  '/haven#haven-scholarships':'/atlas/scholarships', '/haven#haven-scholarship-scenarios':'/atlas/scholarships',
  '/haven#haven-financial':'/haven/finance', '/haven#haven-support-roles':'/haven/plan',
  '/haven#haven-support-plan':'/haven/plan',
};
const legacyNoesisPaths: Readonly<Record<string,string>> = {
  '/lumen':'/noesis', '/lumen/indices':'/noesis/indices', '/lumen/state':'/noesis/state',
  '/lumen/history':'/noesis/history', '/lumen/insights':'/noesis/insights',
  '/lumen/assistant':'/noesis/assistant', '/lumen/advanced':'/noesis/forecast',
  '/lumen/roadmap':'/noesis/roadmap', '/lumen/evidence':'/noesis/evidence',
};
export function resolveFocusedPath(pathname: string, hash = ''): string {
  const path = pathname.replace(/\/+$/, '') || '/';
  const key = path + hash;
  const legacy = Object.prototype.hasOwnProperty.call(legacyModuleAnchors,key) ? legacyModuleAnchors[key] : undefined;
  if (legacy) return legacy;
  if (legacyNoesisPaths[path]) return legacyNoesisPaths[path];
  if (path === '/haven/scholarships') return '/atlas/scholarships';
  if (path === '/student/profile') return '/origo/profile';
  if (path === '/student/transcript') return '/origo/transcript';
  if (path === '/student/storage') return '/origo/data';
  // Legacy country-slug URLs share the query-driven Atlas destination page.
  // The actual selected country remains in ?country=ISO; named subpages stay distinct.
  if (path.startsWith('/atlas/study-abroad/')) {
    const section = path.slice('/atlas/study-abroad/'.length).split('/')[0];
    if (section === 'programs' || section === 'requirements' || section === 'sources') {
      return `/atlas/study-abroad/${section}`;
    }
    return '/atlas/study-abroad';
  }
  if (path === '/study-abroad' || path === '/haven/study-abroad') return '/atlas/study-abroad';
  return path;
}
export function currentFocusedPath(): string {
  return resolveFocusedPath(window.location.pathname, window.location.hash);
}
