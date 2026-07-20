const SEVERITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
const STATUSES = ['Unresolved', 'Investigating', 'Resolved'];

export default function FilterRail({ facets, filters, onChange, onReset }) {
  const set = (field) => (e) => onChange({ ...filters, [field]: e.target.value });

  return (
    <aside className="filter-rail">
      <div className="filter-group">
        <label htmlFor="f-severity">Severity</label>
        <select id="f-severity" value={filters.severity || ''} onChange={set('severity')}>
          <option value="">All severities</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="f-status">Status</label>
        <select id="f-status" value={filters.status || ''} onChange={set('status')}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="f-action">Action</label>
        <select id="f-action" value={filters.action || ''} onChange={set('action')}>
          <option value="">All actions</option>
          {(facets.action || []).map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="f-resourceType">Resource type</label>
        <select id="f-resourceType" value={filters.resourceType || ''} onChange={set('resourceType')}>
          <option value="">All types</option>
          {(facets.resourceType || []).map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="f-region">Region</label>
        <select id="f-region" value={filters.region || ''} onChange={set('region')}>
          <option value="">All regions</option>
          {(facets.region || []).map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="f-role">Role</label>
        <select id="f-role" value={filters.role || ''} onChange={set('role')}>
          <option value="">All roles</option>
          {(facets.role || []).map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label htmlFor="f-dateFrom">From date</label>
        <input id="f-dateFrom" type="date" value={filters.dateFrom || ''} onChange={set('dateFrom')} />
      </div>
      <div className="filter-group">
        <label htmlFor="f-dateTo">To date</label>
        <input id="f-dateTo" type="date" value={filters.dateTo || ''} onChange={set('dateTo')} />
      </div>

      <button className="filter-reset" onClick={onReset}>Reset filters</button>
    </aside>
  );
}
