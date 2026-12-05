import { Badge } from "@astryxdesign/core/Badge";
import type { ReactNode } from 'react';
import type { ModuleUiTone } from '../../lib/moduleUiStatus';

/** One compact, readable state language across student modules. Not a measurement. */
export default function ModuleStateNotice({tone, label, message, children, compact = false}: {
  tone: ModuleUiTone;
  label: string;
  message: string;
  children?: ReactNode;
  compact?: boolean;
}) {
  const badge = tone === 'success' ? { variant: 'success' as const, label: 'Hoàn tất' }
    : tone === 'warning' ? { variant: 'warning' as const, label: 'Cần chú ý' }
    : tone === 'error' ? { variant: 'error' as const, label: 'Có lỗi' }
    : tone === 'loading' ? { variant: 'info' as const, label: 'Đang tải' }
    : { variant: 'neutral' as const, label: 'Thông tin' };
  return <div className={`cla-module-state is-${tone}${compact ? ' is-compact' : ''}`}
    role={tone === 'error' ? 'alert' : 'status'} aria-live={tone === 'error' ? 'assertive' : 'polite'}>
    <Badge className="cla-module-state-badge" variant={badge.variant} label={badge.label} />
    <div className="cla-module-state-body">
      <strong className="cla-module-state-label">{label}</strong>
      <p>{message}</p>
      {children && <div className="cla-module-state-actions">{children}</div>}
    </div>
  </div>;
}
