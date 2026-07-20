import { SeverityBadge, StatusBadge } from './Badges.jsx';

const COLUMNS = [
  { key: 'timestamp', label: 'Timestamp' },
  { key: 'actor', label: 'Actor' },
  { key: 'role', label: 'Role' },
  { key: 'action', label: 'Action' },
  { key: 'resource', label: 'Resource' },
  { key: 'resourceType', label: 'Type' },
  { key: 'ipAddress', label: 'IP address' },
  { key: 'region', label: 'Region' },
  { key: 'severity', label: 'Severity' },
  { key: 'status', label: 'Status' },
];

function formatTimestamp(ts) {
  const d = new Date(ts);
  return d.toISOString().replace('T', ' ').replace('Z', ' UTC');
}

export default function LogTable({ logs, loading, error, sortBy, sortOrder, onSort }) {
  if (error) {
    return <div className="table-wrap"><div className="error-state">Couldn't load logs: {error}</div></div>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {COLUMNS.map((col) => (
              <th
                key={col.key}
                className={sortBy === col.key ? 'active' : ''}
                onClick={() => onSort(col.key)}
              >
                {col.label}{sortBy === col.key ? (sortOrder === 'asc' ? ' ▲' : ' ▼') : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr><td colSpan={COLUMNS.length} className="loading-state">Loading logs…</td></tr>
          ) : logs.length === 0 ? (
            <tr><td colSpan={COLUMNS.length} className="empty-state">No logs match the current filters. Try widening your search or resetting filters.</td></tr>
          ) : (
            logs.map((log) => (
              <tr key={log._id}>
                <td>{formatTimestamp(log.timestamp)}</td>
                <td>{log.actor}</td>
                <td>{log.role}</td>
                <td>{log.action}</td>
                <td>{log.resource}</td>
                <td>{log.resourceType}</td>
                <td>{log.ipAddress}</td>
                <td>{log.region}</td>
                <td><SeverityBadge value={log.severity} /></td>
                <td><StatusBadge value={log.status} /></td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
