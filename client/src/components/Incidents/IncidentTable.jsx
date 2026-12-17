import { BookOpen, ShieldAlert, Trash2 } from 'lucide-react';
import { SeverityBadge, StatusBadge } from '../Common/Badge.jsx';
import { EmptyState } from '../Common/EmptyState.jsx';
import { formatRelativeTime } from '../../utils/formatters.js';

export function IncidentTable({ incidents, onSelect, onDelete, onNewIncident }) {
  if (!incidents.length) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="No matching incidents"
        description="Log a new cloud incident or adjust your active filters to view tracked events."
        action={
          <button type="button" className="btn btn-primary" onClick={onNewIncident}>
            Report Incident
          </button>
        }
      />
    );
  }

  return (
    <div className="panel">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Incident</th>
              <th>Service</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Runbook</th>
              <th>Assignee</th>
              <th>Updated</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {incidents.map((incident) => (
              <tr
                key={incident._id}
                className="clickable-row"
                onClick={() => onSelect(incident)}
              >
                <td>
                  <div className="incident-title">{incident.title}</div>
                  <div className="incident-sub">{incident.summary}</div>
                </td>
                <td>
                  <span className="tag-chip mono">{incident.service}</span>
                </td>
                <td>
                  <SeverityBadge severity={incident.severity} />
                </td>
                <td>
                  <StatusBadge status={incident.status} />
                </td>
                <td>
                  {incident.runbook ? (
                    <span className="tag-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <BookOpen size={12} />
                      {incident.runbook.title}
                    </span>
                  ) : (
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>None</span>
                  )}
                </td>
                <td>{incident.assignee || 'Unassigned'}</td>
                <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {formatRelativeTime(incident.updatedAt)}
                </td>
                <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-label={`Delete incident ${incident.title}`}
                    onClick={() => onDelete(incident)}
                  >
                    <Trash2 size={15} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
