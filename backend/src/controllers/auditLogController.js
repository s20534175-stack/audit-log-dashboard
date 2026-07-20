const AuditLog = require('../models/AuditLog');
const { buildFilterQuery, buildSort } = require('../utils/buildQuery');

const MAX_BULK_SIZE = 10000;
const REQUIRED_FIELDS = [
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
];

/**
 * POST /api/logs/bulk
 * Accepts { logs: [...] } with up to 10,000 records and stores them in one
 * request. Uses insertMany with ordered:false so one bad record doesn't
 * abort the whole batch, and validation is left to Mongoose per-document.
 */
async function bulkUpload(req, res, next) {
  try {
    const { logs } = req.body;

    if (!Array.isArray(logs)) {
      return res.status(400).json({ error: 'Request body must contain a "logs" array.' });
    }
    if (logs.length === 0) {
      return res.status(400).json({ error: 'The "logs" array is empty.' });
    }
    if (logs.length > MAX_BULK_SIZE) {
      return res.status(400).json({
        error: `Batch too large. Max ${MAX_BULK_SIZE} records per request, received ${logs.length}.`,
      });
    }

    // Quick structural pre-check so we fail fast with a helpful message
    // rather than a generic Mongoose validation dump.
    const invalidIndex = logs.findIndex((log) =>
      REQUIRED_FIELDS.some((field) => log[field] === undefined || log[field] === null || log[field] === '')
    );
    if (invalidIndex !== -1) {
      return res.status(400).json({
        error: `Record at index ${invalidIndex} is missing one or more required fields: ${REQUIRED_FIELDS.join(', ')}.`,
      });
    }

    const docs = logs.map((log) => ({ ...log, timestamp: new Date(log.timestamp) }));

    const result = await AuditLog.insertMany(docs, { ordered: false });

    return res.status(201).json({
      message: 'Bulk upload complete.',
      insertedCount: result.length,
    });
  } catch (err) {
    // insertMany with ordered:false still throws a BulkWriteError if any
    // documents fail validation; surface a partial-success summary instead
    // of a raw 500.
    if (err.name === 'MongoBulkWriteError' || err.writeErrors) {
      const inserted = err.result?.result?.nInserted ?? 0;
      const failed = err.writeErrors?.length ?? 0;
      return res.status(207).json({
        message: 'Bulk upload finished with some errors.',
        insertedCount: inserted,
        failedCount: failed,
        sampleErrors: (err.writeErrors || []).slice(0, 5).map((e) => e.errmsg || e.err?.errmsg),
      });
    }
    return next(err);
  }
}

/**
 * GET /api/logs
 * Server-side filter + search + sort + paginate, per spec section 3/4.
 * Query params: page, limit, sortBy, sortOrder, search, dateFrom, dateTo,
 * plus one param per filterable field (actor, role, action, resourceType,
 * ipAddress, region, severity, status) — comma-separated for multi-select.
 */
async function listLogs(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 200);
    const skip = (page - 1) * limit;

    const filter = buildFilterQuery(req.query);
    const sort = buildSort(req.query);

    const [data, total] = await Promise.all([
      AuditLog.find(filter).sort(sort).skip(skip).limit(limit).lean(),
      AuditLog.countDocuments(filter),
    ]);

    return res.json({
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/logs/facets
 * Returns distinct values for each filterable field so the frontend can
 * populate filter dropdowns without hardcoding options.
 */
async function getFacets(req, res, next) {
  try {
    const fields = ['role', 'action', 'resourceType', 'region', 'severity', 'status'];
    const results = await Promise.all(fields.map((f) => AuditLog.distinct(f)));
    const facets = {};
    fields.forEach((f, i) => {
      facets[f] = results[i].sort();
    });
    return res.json(facets);
  } catch (err) {
    return next(err);
  }
}

/** GET /api/logs/:id */
async function getLogById(req, res, next) {
  try {
    const log = await AuditLog.findById(req.params.id).lean();
    if (!log) return res.status(404).json({ error: 'Log not found.' });
    return res.json(log);
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/logs/stats
 * Severity breakdown for the current filter set (excluding pagination),
 * powers the header "signal strip". A cheap aggregation since severity is
 * indexed and the collection stays well under a few hundred thousand docs
 * for this exercise's scale.
 */
async function getStats(req, res, next) {
  try {
    const filter = buildFilterQuery(req.query);
    const results = await AuditLog.aggregate([
      { $match: filter },
      { $group: { _id: '$severity', count: { $sum: 1 } } },
    ]);
    const counts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
    let total = 0;
    results.forEach((r) => {
      counts[r._id] = r.count;
      total += r.count;
    });
    return res.json({ counts, total });
  } catch (err) {
    return next(err);
  }
}

module.exports = { bulkUpload, listLogs, getFacets, getLogById, getStats };
