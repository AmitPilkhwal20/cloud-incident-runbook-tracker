import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { INCIDENT_SEVERITIES, INCIDENT_STATUSES } from '../../constants/options.js';

const INITIAL_FORM = {
  title: '',
  service: '',
  severity: 'SEV3',
  status: 'OPEN',
  assignee: '',
  runbook: '',
  summary: '',
};

export function IncidentFormModal({
  open,
  runbooks,
  presetRunbook = null,
  submitting,
  error,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (presetRunbook) {
      setForm({
        ...INITIAL_FORM,
        service: presetRunbook.service || '',
        runbook: presetRunbook._id || '',
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [open, presetRunbook]);

  if (!open) return null;

  function validate() {
    const errs = {};
    if (form.title.trim().length < 4) {
      errs.title = 'Title must be at least 4 characters.';
    }
    if (!form.service.trim()) {
      errs.service = 'Affected service name is required.';
    }
    if (!form.summary.trim()) {
      errs.summary = 'Incident summary is required.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      title: form.title.trim(),
      service: form.service.trim(),
      severity: form.severity,
      status: form.status,
      assignee: form.assignee.trim() || 'Unassigned',
      runbook: form.runbook || null,
      summary: form.summary.trim(),
    });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="inc-form-title">
      <div className="modal">
        <div className="modal-header">
          <h3 id="inc-form-title">Report Cloud Incident</h3>
          <button type="button" className="btn btn-ghost" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {error && <div className="alert-banner">{error}</div>}

            <div className="form-grid">
              <div className="form-field full">
                <label className="form-label" htmlFor="inc-title">
                  Incident Title *
                </label>
                <input
                  id="inc-title"
                  className="input"
                  placeholder="e.g. Elevated 504 timeouts on /checkout"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
                {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="inc-service">
                  Affected Service *
                </label>
                <input
                  id="inc-service"
                  className="input"
                  placeholder="e.g. billing-api"
                  value={form.service}
                  onChange={(e) => setForm({ ...form, service: e.target.value })}
                />
                {fieldErrors.service && <span className="field-error">{fieldErrors.service}</span>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="inc-assignee">
                  Assignee
                </label>
                <input
                  id="inc-assignee"
                  className="input"
                  placeholder="e.g. Amit Pilkhwal"
                  value={form.assignee}
                  onChange={(e) => setForm({ ...form, assignee: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="inc-severity">
                  Severity
                </label>
                <select
                  id="inc-severity"
                  className="select"
                  value={form.severity}
                  onChange={(e) => setForm({ ...form, severity: e.target.value })}
                >
                  {INCIDENT_SEVERITIES.map((sev) => (
                    <option key={sev} value={sev}>
                      {sev}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="inc-status">
                  Initial Status
                </label>
                <select
                  id="inc-status"
                  className="select"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {INCIDENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="inc-runbook">
                  Link DevOps Runbook (optional)
                </label>
                <select
                  id="inc-runbook"
                  className="select"
                  value={form.runbook}
                  onChange={(e) => setForm({ ...form, runbook: e.target.value })}
                >
                  <option value="">No runbook linked</option>
                  {runbooks.map((rb) => (
                    <option key={rb._id} value={rb._id}>
                      {rb.title} ({rb.service})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="inc-summary">
                  Impact &amp; Symptoms Summary *
                </label>
                <textarea
                  id="inc-summary"
                  className="textarea"
                  rows={3}
                  placeholder="Describe user impact, affected region, error rate, or alert source..."
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                />
                {fieldErrors.summary && <span className="field-error">{fieldErrors.summary}</span>}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
