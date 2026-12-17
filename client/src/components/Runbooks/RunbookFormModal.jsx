import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { RUNBOOK_CATEGORIES } from '../../constants/options.js';

const INITIAL_FORM = {
  title: '',
  service: '',
  category: 'Database',
  owner: '',
  summary: '',
  tagsInput: '',
  steps: [''],
};

export function RunbookFormModal({
  open,
  editingRunbook,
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
    if (editingRunbook) {
      setForm({
        title: editingRunbook.title || '',
        service: editingRunbook.service || '',
        category: editingRunbook.category || 'General',
        owner: editingRunbook.owner || '',
        summary: editingRunbook.summary || '',
        tagsInput: (editingRunbook.tags || []).join(', '),
        steps: editingRunbook.steps?.length ? [...editingRunbook.steps] : [''],
      });
    } else {
      setForm(INITIAL_FORM);
    }
  }, [open, editingRunbook]);

  if (!open) return null;

  function updateStep(index, value) {
    setForm((prev) => {
      const nextSteps = [...prev.steps];
      nextSteps[index] = value;
      return { ...prev, steps: nextSteps };
    });
  }

  function addStep() {
    setForm((prev) => ({ ...prev, steps: [...prev.steps, ''] }));
  }

  function removeStep(index) {
    setForm((prev) => ({
      ...prev,
      steps: prev.steps.length > 1 ? prev.steps.filter((_, i) => i !== index) : [''],
    }));
  }

  function validate() {
    const errs = {};
    if (form.title.trim().length < 3) {
      errs.title = 'Runbook title must be at least 3 characters.';
    }
    if (!form.service.trim()) {
      errs.service = 'Service name is required.';
    }
    if (!form.owner.trim()) {
      errs.owner = 'Owner team or engineer is required.';
    }
    if (!form.summary.trim()) {
      errs.summary = 'Summary is required.';
    }
    const cleanSteps = form.steps.map((s) => s.trim()).filter(Boolean);
    if (!cleanSteps.length) {
      errs.steps = 'Add at least one actionable step.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    const tags = form.tagsInput
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    onSubmit({
      title: form.title.trim(),
      service: form.service.trim(),
      category: form.category,
      owner: form.owner.trim(),
      summary: form.summary.trim(),
      tags,
      steps: form.steps.map((s) => s.trim()).filter(Boolean),
    });
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="rb-form-title">
      <div className="modal">
        <div className="modal-header">
          <h3 id="rb-form-title">{editingRunbook ? 'Edit Runbook' : 'Create DevOps Runbook'}</h3>
          <button type="button" className="btn btn-ghost" aria-label="Close modal" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {error && <div className="alert-banner">{error}</div>}

            <div className="form-grid">
              <div className="form-field full">
                <label className="form-label" htmlFor="rb-title">
                  Runbook Title *
                </label>
                <input
                  id="rb-title"
                  className="input"
                  placeholder="e.g. Kubernetes CrashLoopBackOff Pod Triage"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
                {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="rb-service">
                  Target Service *
                </label>
                <input
                  id="rb-service"
                  className="input"
                  placeholder="e.g. auth-gateway"
                  value={form.service}
                  onChange={(e) => setForm({ ...form, service: e.target.value })}
                />
                {fieldErrors.service && <span className="field-error">{fieldErrors.service}</span>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="rb-category">
                  Category
                </label>
                <select
                  id="rb-category"
                  className="select"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {RUNBOOK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="rb-owner">
                  Owner Team / Lead *
                </label>
                <input
                  id="rb-owner"
                  className="input"
                  placeholder="e.g. Platform SRE"
                  value={form.owner}
                  onChange={(e) => setForm({ ...form, owner: e.target.value })}
                />
                {fieldErrors.owner && <span className="field-error">{fieldErrors.owner}</span>}
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="rb-tags">
                  Tags (comma-separated)
                </label>
                <input
                  id="rb-tags"
                  className="input"
                  placeholder="k8s, rollback, oomkill"
                  value={form.tagsInput}
                  onChange={(e) => setForm({ ...form, tagsInput: e.target.value })}
                />
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="rb-summary">
                  Summary *
                </label>
                <textarea
                  id="rb-summary"
                  className="textarea"
                  rows={2}
                  placeholder="When should engineers use this runbook?"
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                />
                {fieldErrors.summary && <span className="field-error">{fieldErrors.summary}</span>}
              </div>

              <div className="form-field full">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label className="form-label">Remediation Steps *</label>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addStep}>
                    <Plus size={14} />
                    Add Step
                  </button>
                </div>

                {form.steps.map((step, index) => (
                  <div key={index} style={{ display: 'flex', gap: '0.45rem', marginTop: '0.35rem' }}>
                    <input
                      className="input"
                      placeholder={`Step ${index + 1}...`}
                      value={step}
                      onChange={(e) => updateStep(index, e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-ghost"
                      aria-label={`Remove step ${index + 1}`}
                      onClick={() => removeStep(index)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                {fieldErrors.steps && <span className="field-error">{fieldErrors.steps}</span>}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : editingRunbook ? 'Save Changes' : 'Create Runbook'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
