export default function EmptyState({ title, message, action }) {
  return (
    <div className="empty-state">
      {title && <h3 className="empty-state-title">{title}</h3>}
      <p className="empty-state-text">{message}</p>
      {action}
    </div>
  );
}

