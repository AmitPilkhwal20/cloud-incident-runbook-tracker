export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="panel empty-state">
      {Icon && <Icon size={34} strokeWidth={1.6} />}
      <h3>{title}</h3>
      <p style={{ margin: '0 auto 1rem', maxWidth: 420, fontSize: '0.88rem' }}>{description}</p>
      {action}
    </div>
  );
}
