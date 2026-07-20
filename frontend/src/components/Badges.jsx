export function SeverityBadge({ value }) {
  return <span className={`badge ${value}`}>{value}</span>;
}

export function StatusBadge({ value }) {
  return <span className={`badge status-${value}`}>{value}</span>;
}
