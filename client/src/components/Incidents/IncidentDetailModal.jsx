import { useEffect, useState } from 'react';
import { BookOpen, Send, X } from 'lucide-react';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../../constants/options.js';
import { SeverityBadge, StatusBadge } from '../Common/Badge.jsx';
import { formatTimestamp } from '../../utils/formatters.js';

export function IncidentDetailModal({
  incident,
  runbooks,
  busy,
  onClose,
  onUpdateIncident,
  onAddNote,
}) {
  const [rootCause, setRootCause] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [assignee, setAssignee] = useState('');
  const [severity, setSeverity] = useState('SEV3');
  const [selectedRunbook, setSelectedRunbook] = useState('');
  const [noteMessage, setNoteMessage] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('');
  const [checkedSteps, setCheckedSteps] = useState({});

  useEffect(() => {
    if (!incident) return;
    setRootCause(incident.rootCause || '');
    setResolutionNotes(incident.resolutionNotes || '');
    setAssignee(incident.assignee || '');
    setSeverity(incident.severity || 'SEV3');
    setSelectedRunbook(incident.runbook?._id || '');
    setCheckedSteps({});
    setNoteMessage('');
  }, [incident]);

  if (!incident) return null;

  function toggleStep(idx) {
    setCheckedSteps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  }

  function handleSaveDetails(e) {
    e.preventDefault();
    onUpdateIncident(incident._id, {
      severity,
      rootCause: rootCause.trim(),
      resolutionNotes: resolutionNotes.trim(),
      assignee: assignee.trim() || 'Unassigned',
      runbook: selectedRunbook || null,
    });
  }

  function handlePostNote(e) {
    e.preventDefault();
    if (!noteMessage.trim()) return;
    onAddNote(incident._id, {
      message: noteMessage.trim(),
      author: noteAuthor.trim() || assignee.trim() || 'On-Call Engineer',
    });
    setNoteMessage('');
  }

  const timeline = [...(incident.timeline || [])].reverse();

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <div className="modal modal-wide">
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <SeverityBadge severity={incident.severity} />
              <StatusBadge status={incident.status} />
              <span className="tag-chip mono">{incident.service}</span>
            </div>
            <h3 id="detail-title" style={{ marginTop: '0.45rem' }}>
              {incident.title}
            </h3>
          </div>
          <button type="button" className="btn btn-ghost" aria-label="Close detail" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div className="detail-split">
            <div>
              <div className="section-card">
                <h4 className="section-title">Workflow Status</h4>
                <div className="status-pills">
                  {INCIDENT_STATUSES.map((status) => (
                    <button
                      key={status}
                      type="button"
                      disabled={busy}
                      className={`status-pill-btn ${incident.status === status ? 'active' : ''}`}
                      onClick={() => onUpdateIncident(incident._id, { status })}
                    >
                      {status}
                    </button>
                  ))}
                </div>
                <p style={{ margin: '0.7rem 0 0', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  {incident.summary}
                </p>
                <div style={{ marginTop: '0.55rem', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Opened: {formatTimestamp(incident.createdAt)}
                  {incident.resolvedAt ? ` · Resolved: ${formatTimestamp(incident.resolvedAt)}` : ''}
                </div>
              </div>

              <form className="section-card" onSubmit={handleSaveDetails}>
                <h4 className="section-title">Investigation &amp; Root Cause</h4>
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label" htmlFor="detail-severity">
                      Severity
                    </label>
                    <select
                      id="detail-severity"
                      className="select"
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                    >
                      {INCIDENT_SEVERITIES.map((sev) => (
                        <option key={sev} value={sev}>
                          {sev}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="detail-assignee">
                      Assignee
                    </label>
                    <input
                      id="detail-assignee"
                      className="input"
                      value={assignee}
                      onChange={(e) => setAssignee(e.target.value)}
                    />
                  </div>

                  <div className="form-field full">
                    <label className="form-label" htmlFor="detail-runbook">
                      Linked Runbook
                    </label>
                    <select
                      id="detail-runbook"
                      className="select"
                      value={selectedRunbook}
                      onChange={(e) => setSelectedRunbook(e.target.value)}
                    >
                      <option value="">None</option>
                      {runbooks.map((rb) => (
                        <option key={rb._id} value={rb._id}>
                          {rb.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field full">
                    <label className="form-label" htmlFor="detail-rc">
                      Root Cause Analysis
                    </label>
                    <textarea
                      id="detail-rc"
                      className="textarea"
                      rows={2}
                      placeholder="Identify triggering deployment, query, or infra failure..."
                      value={rootCause}
                      onChange={(e) => setRootCause(e.target.value)}
                    />
                  </div>

                  <div className="form-field full">
                    <label className="form-label" htmlFor="detail-res">
                      Resolution &amp; Follow-up Actions
                    </label>
                    <textarea
                      id="detail-res"
                      className="textarea"
                      rows={2}
                      placeholder="Document mitigation steps and permanent fix..."
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                    />
                  </div>
                </div>

                <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    Save Investigation Notes
                  </button>
                </div>
              </form>

              <div className="section-card">
                <h4 className="section-title">Incident Timeline</h4>
                <form
                  onSubmit={handlePostNote}
                  style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.85rem', flexWrap: 'wrap' }}
                >
                  <input
                    className="input"
                    style={{ flex: '1 1 200px' }}
                    placeholder="Add timeline update (e.g. Scaled pods to 6)..."
                    value={noteMessage}
                    onChange={(e) => setNoteMessage(e.target.value)}
                  />
                  <input
                    className="input"
                    style={{ flex: '0 1 130px' }}
                    placeholder="Author"
                    value={noteAuthor}
                    onChange={(e) => setNoteAuthor(e.target.value)}
                  />
                  <button type="submit" className="btn btn-secondary btn-sm" disabled={busy || !noteMessage.trim()}>
                    <Send size={13} />
                    Post
                  </button>
                </form>

                <ul className="timeline-list">
                  {timeline.map((event) => (
                    <li className="timeline-item" key={event._id || `${event.createdAt}-${event.message}`}>
                      <div>{event.message}</div>
                      <div className="timeline-meta">
                        {event.author} · {formatTimestamp(event.createdAt)}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <div className="section-card">
                <h4 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <BookOpen size={14} />
                  Linked Runbook Checklist
                </h4>

                {incident.runbook ? (
                  <>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>
                      {incident.runbook.title}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      Category: {incident.runbook.category} · Owner: {incident.runbook.owner}
                    </div>
                    <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '0.55rem 0 0.85rem' }}>
                      {incident.runbook.summary}
                    </p>
                    <div>
                      {(incident.runbook.steps || []).map((step, idx) => (
                        <label
                          key={idx}
                          className={`checklist-step ${checkedSteps[idx] ? 'checked' : ''}`}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(checkedSteps[idx])}
                            onChange={() => toggleStep(idx)}
                          />
                          <span>
                            <strong>{idx + 1}.</strong> {step}
                          </span>
                        </label>
                      ))}
                    </div>
                  </>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    No runbook linked yet. Select a runbook in the Investigation panel on the left to
                    load actionable remediation steps here.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
