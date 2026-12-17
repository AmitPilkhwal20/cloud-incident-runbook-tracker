import { RotateCcw, Search } from 'lucide-react';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../../constants/options.js';

export function IncidentFilters({ filters, onChange, onReset }) {
  const hasActiveFilter =
    filters.q || filters.status !== 'ALL' || filters.severity !== 'ALL';

  return (
    <div className="toolbar">
      <div className="search-box">
        <Search size={16} />
        <input
          type="text"
          className="input"
          placeholder="Search incidents by title, service, or assignee..."
          aria-label="Search incidents"
          value={filters.q}
          onChange={(e) => onChange({ ...filters, q: e.target.value })}
        />
      </div>

      <select
        className="select filter-select"
        aria-label="Filter by status"
        value={filters.status}
        onChange={(e) => onChange({ ...filters, status: e.target.value })}
      >
        <option value="ALL">All Statuses</option>
        {INCIDENT_STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>

      <select
        className="select filter-select"
        aria-label="Filter by severity"
        value={filters.severity}
        onChange={(e) => onChange({ ...filters, severity: e.target.value })}
      >
        <option value="ALL">All Severities</option>
        {INCIDENT_SEVERITIES.map((sev) => (
          <option key={sev} value={sev}>
            {sev}
          </option>
        ))}
      </select>

      {hasActiveFilter && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onReset}>
          <RotateCcw size={14} />
          Reset
        </button>
      )}
    </div>
  );
}
