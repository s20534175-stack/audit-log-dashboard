const PAGE_SIZES = [25, 50, 100, 200];

export default function Pagination({ page, totalPages, total, limit, onPageChange, onLimitChange }) {
  return (
    <div className="pagination">
      <span>
        Page {page} of {totalPages} · {total.toLocaleString()} total records
      </span>
      <div className="pagination-controls">
        <select value={limit} onChange={(e) => onLimitChange(Number(e.target.value))}>
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>{size} / page</option>
          ))}
        </select>
        <button onClick={() => onPageChange(1)} disabled={page <= 1}>« First</button>
        <button onClick={() => onPageChange(page - 1)} disabled={page <= 1}>‹ Prev</button>
        <button onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}>Next ›</button>
        <button onClick={() => onPageChange(totalPages)} disabled={page >= totalPages}>Last »</button>
      </div>
    </div>
  );
}
