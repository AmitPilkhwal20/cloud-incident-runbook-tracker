import { AlertTriangle, CheckCircle2, Clock, Flame } from 'lucide-react';
import { formatDurationMinutes } from '../../utils/formatters.js';

export function StatsGrid({ stats }) {
  const cards = [
    {
      label: 'Active Incidents',
      value: stats?.active ?? 0,
      icon: AlertTriangle,
      tone: 'amber',
    },
    {
      label: 'Critical (SEV1 / SEV2)',
      value: stats?.criticalActive ?? 0,
      icon: Flame,
      tone: 'critical',
    },
    {
      label: 'Resolved Incidents',
      value: stats?.resolved ?? 0,
      icon: CheckCircle2,
      tone: 'success',
    },
    {
      label: 'Avg Resolution Time',
      value: formatDurationMinutes(stats?.avgResolutionMinutes),
      icon: Clock,
      tone: '',
    },
  ];

  return (
    <section className="stats-grid" aria-label="Incident KPI summary">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div className="stat-card" key={card.label}>
            <div>
              <div className="stat-label">{card.label}</div>
              <div className="stat-value">{card.value}</div>
            </div>
            <div className={`stat-icon ${card.tone}`} aria-hidden="true">
              <Icon size={20} />
            </div>
          </div>
        );
      })}
    </section>
  );
}
