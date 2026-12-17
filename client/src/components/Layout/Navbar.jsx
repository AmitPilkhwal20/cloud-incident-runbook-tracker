import { Activity, BookOpen, ShieldAlert } from 'lucide-react';

export function Navbar({ activeTab, onTabChange, health }) {
  const isOnline = health?.database?.state === 'connected';
  const dbLabel = isOnline
    ? `DB Connected (${health.database.mode})`
    : health
      ? 'DB Disconnected'
      : 'Checking API...';

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <Activity size={20} />
          </div>
          <div>
            <h1 className="brand-title">OpsPulse</h1>
            <p className="brand-subtitle">Cloud Incident &amp; Runbook Tracker</p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Primary">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'incidents' ? 'active' : ''}`}
            onClick={() => onTabChange('incidents')}
          >
            <ShieldAlert size={16} />
            Incidents
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'runbooks' ? 'active' : ''}`}
            onClick={() => onTabChange('runbooks')}
          >
            <BookOpen size={16} />
            Runbooks
          </button>
        </nav>

        <div className="health-pill" title="Live backend API and MongoDB status">
          <span className={`health-dot ${isOnline ? 'online' : health ? 'offline' : ''}`} />
          <span>{dbLabel}</span>
        </div>
      </div>
    </header>
  );
}
