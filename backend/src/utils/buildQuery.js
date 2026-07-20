const EXACT_MATCH_FIELDS = [
  'actor',
  'role',
  'action',
  'resourceType',
  'ipAddress',
  'region',
  'severity',
  'status',
];

/**
 * Builds a MongoDB filter object from validated query params.
 * Supports:
 *  - exact-match filters for each field in EXACT_MATCH_FIELDS
 *    (comma-separated values -> $in, e.g. severity=HIGH,CRITICAL)
 *  - dateFrom / dateTo range filter on `timestamp`
 *  - free-text `search` across actor/action/resource/ipAddress via $text
 */
function buildFilterQuery(query) {
  const filter = {};

  for (const field of EXACT_MATCH_FIELDS) {
    const raw = query[field];
    if (raw) {
      const values = String(raw)
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      if (values.length === 1) {
        filter[field] = field === 'severity' || field === 'status' ? values[0] : new RegExp(`^${escapeRegex(values[0])}$`, 'i');
      } else if (values.length > 1) {
        filter[field] = { $in: values };
      }
    }
  }

  if (query.dateFrom || query.dateTo) {
    filter.timestamp = {};
    if (query.dateFrom) filter.timestamp.$gte = new Date(query.dateFrom);
    if (query.dateTo) filter.timestamp.$lte = new Date(query.dateTo);
  }

  if (query.search) {
    filter.$text = { $search: String(query.search) };
  }

  return filter;
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORTABLE_FIELDS = new Set([
  'actor',
  'role',
  'action',
  'resource',
  'resourceType',
  'ipAddress',
  'region',
  'severity',
  'status',
  'timestamp',
]);

function buildSort(query) {
  const sortBy = SORTABLE_FIELDS.has(query.sortBy) ? query.sortBy : 'timestamp';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  return { [sortBy]: sortOrder };
}

module.exports = { buildFilterQuery, buildSort, EXACT_MATCH_FIELDS, SORTABLE_FIELDS };
