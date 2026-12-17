import { SEVERITY_META, STATUS_META } from '../../constants/options.js';

export function SeverityBadge({ severity }) {
  const meta = SEVERITY_META[severity] || { label: severity, className: 'badge-sev4' };
  return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || { label: status, className: 'badge-open' };
  return <span className={`badge ${meta.className}`}>{meta.label}</span>;
}
