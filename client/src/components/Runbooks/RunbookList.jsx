import { BookOpen, Pencil, PlusCircle, RotateCcw, Search, Trash2 } from 'lucide-react';
import { RUNBOOK_CATEGORIES } from '../../constants/options.js';
import { EmptyState } from '../Common/EmptyState.jsx';

export function RunbookList({
  runbooks,
  filters,
  onFilterChange,
  onResetFilters,
  onNewRunbook,
  onEditRunbook,
  onDeleteRunbook,
  onCreateIncidentFromRunbook,
}) {
  const hasFilters = filters.q || filters.category !== 'ALL';

  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            type="text"
            className="input"
            placeholder="Search runbooks by title, service, or tag..."
            aria-label="Search runbooks"
            value={filters.q}
            onChange={(e) => onFilterChange({ ...filters, q: e.target.value })}
          />
        </div>

        <select
          className="select filter-select"
          aria-label="Filter runbooks by category"
          value={filters.category}
          onChange={(e) => onFilterChange({ ...filters, category: e.target.value })}
        >
          <option value="ALL">All Categories</option>
          {RUNBOOK_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={onResetFilters}>
            <RotateCcw size={14} />
            Reset
          </button>
        )}
      </div>

      {!runbooks.length ? (
        <EmptyState
          icon={BookOpen}
          title="No runbooks found"
          description="Create standardized DevOps recovery playbooks so on-call engineers can resolve incidents faster."
          action={
            <button type="button" className="btn btn-primary" onClick={onNewRunbook}>
              Create Runbook
            </button>
          }
        />
      ) : (
        <div className="runbook-grid">
          {runbooks.map((rb) => (
            <article className="runbook-card" key={rb._id}>
              <div className="runbook-card-header">
                <div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                    <span className="tag-chip mono">{rb.service}</span>
                    <span className="tag-chip">{rb.category}</span>
                  </div>
                  <h3>{rb.title}</h3>
                </div>
                <div style={{ display: 'flex', gap: '0.2rem' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-label={`Edit runbook ${rb.title}`}
                    onClick={() => onEditRunbook(rb)}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    aria-label={`Delete runbook ${rb.title}`}
                    onClick={() => onDeleteRunbook(rb)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <p className="runbook-summary">{rb.summary}</p>

              <ol className="runbook-steps-preview">
                {(rb.steps || []).slice(0, 3).map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
                {(rb.steps || []).length > 3 && (
                  <li style={{ listStyle: 'none', color: 'var(--text-muted)' }}>
                    +{rb.steps.length - 3} more step(s)
                  </li>
                )}
              </ol>

              {rb.tags?.length > 0 && (
                <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                  {rb.tags.map((tag) => (
                    <span key={tag} className="tag-chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="runbook-footer">
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Owner: {rb.owner}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onCreateIncidentFromRunbook(rb)}
                >
                  <PlusCircle size={14} />
                  Log Incident
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
