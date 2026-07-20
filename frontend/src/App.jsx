import { useCallback, useEffect, useState } from 'react';
import { fetchLogs, fetchFacets, fetchStats } from './api/auditLogs.js';
import useDebounce from './hooks/useDebounce.js';
import FilterRail from './components/FilterRail.jsx';
import LogTable from './components/LogTable.jsx';
import Pagination from './components/Pagination.jsx';
import SignalStrip from './components/SignalStrip.jsx';
import UploadModal from './components/UploadModal.jsx';

const DEFAULT_FILTERS = {
  severity: '', status: '', action: '', resourceType: '', region: '', role: '',
  dateFrom: '', dateTo: '',
};

export default function App() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 350);

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [sortBy, setSortBy] = useState('timestamp');
  const [sortOrder, setSortOrder] = useState('desc');

  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [facets, setFacets] = useState({});
  const [stats, setStats] = useState({ counts: {}, total: 0 });
  const [uploadOpen, setUploadOpen] = useState(false);

  const queryParams = {
    page, limit, sortBy, sortOrder, search: debouncedSearch, ...filters,
  };
  // Stable key so effects only re-fire when the actual query changes.
  const queryKey = JSON.stringify(queryParams);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchLogs(queryParams);
      setLogs(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  const loadStats = useCallback(async () => {
    try {
      const { search, page: _p, limit: _l, sortBy: _s, sortOrder: _so, ...filterOnly } = queryParams;
      const res = await fetchStats({ search, ...filterOnly });
      setStats(res);
    } catch {
      // Non-critical: silently skip if stats fail, table still works.
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  useEffect(() => { loadLogs(); }, [loadLogs]);
  useEffect(() => { loadStats(); }, [loadStats]);

  useEffect(() => {
    fetchFacets().then(setFacets).catch(() => {});
  }, []);

  // Reset to page 1 whenever filters or search change.
  useEffect(() => { setPage(1); }, [debouncedSearch, filters]);

  function handleSort(column) {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS);
    setSearchInput('');
  }

  function handleUploaded() {
    loadLogs();
    loadStats();
    fetchFacets().then(setFacets).catch(() => {});
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" />
          <div>
            <div className="brand-title">Audit Log Dashboard</div>
            <div className="brand-subtitle">security-engineering / system-audit-logs</div>
          </div>
        </div>
        <div className="header-actions">
          <button className="btn-primary" onClick={() => setUploadOpen(true)}>Bulk upload</button>
        </div>
      </header>

      <SignalStrip counts={stats.counts} total={stats.total} />

      <div className="main-layout">
        <FilterRail
          facets={facets}
          filters={filters}
          onChange={setFilters}
          onReset={handleResetFilters}
        />

        <div className="content">
          <div className="toolbar">
            <div className="search-box">
              <span className="search-icon">⌕</span>
              <input
                type="text"
                placeholder="Search actor, action, resource, or IP…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <span className="result-count">
              {loading ? 'Searching…' : `${pagination.total.toLocaleString()} matching records`}
            </span>
          </div>

          <LogTable
            logs={logs}
            loading={loading}
            error={error}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={handleSort}
          />

          <Pagination
            page={page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={(l) => { setLimit(l); setPage(1); }}
          />
        </div>
      </div>

      {uploadOpen && (
        <UploadModal onClose={() => setUploadOpen(false)} onUploaded={handleUploaded} />
      )}
    </div>
  );
}
