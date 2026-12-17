export const INCIDENT_SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];
export const INCIDENT_STATUSES = ['OPEN', 'INVESTIGATING', 'MITIGATED', 'RESOLVED'];

export const RUNBOOK_CATEGORIES = [
  'Database',
  'Kubernetes',
  'Networking',
  'CI/CD',
  'Auth',
  'Storage',
  'General',
];

export const SEVERITY_META = {
  SEV1: { label: 'SEV1 · Critical', className: 'badge-sev1' },
  SEV2: { label: 'SEV2 · High', className: 'badge-sev2' },
  SEV3: { label: 'SEV3 · Medium', className: 'badge-sev3' },
  SEV4: { label: 'SEV4 · Low', className: 'badge-sev4' },
};

export const STATUS_META = {
  OPEN: { label: 'Open', className: 'badge-open' },
  INVESTIGATING: { label: 'Investigating', className: 'badge-investigating' },
  MITIGATED: { label: 'Mitigated', className: 'badge-mitigated' },
  RESOLVED: { label: 'Resolved', className: 'badge-resolved' },
};
