# Audit Log Dashboard

A dashboard for security engineers to bulk-upload, view, filter, search, sort,
and investigate system audit logs. Built with React (Vite), Node.js, Express,
and MongoDB.

**Live demo:** https://audit-log-dashboard-beta.vercel.app
**API:** https://audit-log-dashboard-y6o1.onrender.com

---

## Stack

| Layer    | Tech                                   |
|----------|-----------------------------------------|
| Frontend | React 18, Vite, plain CSS (no framework)|
| Backend  | Node.js, Express                        |
| Database | MongoDB (Mongoose)                      |

---

## Project structure

```
audit-log-dashboard/
├── backend/
│   ├── src/
│   │   ├── controllers/auditLogController.js   # bulk upload, list, facets, stats
│   │   ├── models/AuditLog.js                   # schema + indexes
│   │   ├── routes/auditLogRoutes.js
│   │   ├── middleware/errorHandler.js
│   │   ├── utils/buildQuery.js                  # filter/sort query builder
│   │   ├── utils/seed.js                        # generates + bulk-inserts demo data
│   │   ├── app.js
│   │   └── server.js
│   └── package.json
└── frontend/
    ├── src/
    │   ├── api/auditLogs.js                     # fetch wrappers
    │   ├── components/                           # FilterRail, LogTable, Pagination, etc.
    │   ├── hooks/useDebounce.js
    │   ├── App.jsx
    │   └── index.css
    └── package.json
```

---

## Running locally

### Prerequisites
- Node.js 18+
- A MongoDB connection string (local `mongod`, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# edit .env and set MONGO_URI to your connection string
npm run dev        # starts on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env
# VITE_API_BASE_URL defaults to http://localhost:5000/api, adjust if needed
npm run dev         # starts on http://localhost:5173
```

### 3. Load sample data (optional but recommended for a demo)

With the backend running, generate and bulk-insert realistic sample logs:

```bash
cd backend
npm run seed -- --count=5000
```

This calls the bulk upload endpoint in batches of 2,000, so it also doubles
as a live test of the bulk-insert path. You can also upload any JSON file
(array of log objects, or `{ "logs": [...] }`) through the **Bulk upload**
button in the UI — it accepts up to 10,000 records per request, matching the
spec.

Each log record follows the exact shape from the assignment:

```json
{
  "actor": "priya.nair@company.com",
  "role": "admin",
  "action": "DELETE_USER",
  "resource": "/api/users/334",
  "resourceType": "USER",
  "ipAddress": "192.168.1.45",
  "region": "ap-south-1",
  "severity": "HIGH",
  "status": "Unresolved",
  "timestamp": "2025-06-14T08:32:11Z"
}
```

---

## Deployment (what I used)

- **Backend** → [Render](https://render.com) (Web Service, root dir `backend`,
  build command `npm install`, start command `npm start`, env vars from `.env.example`)
- **Frontend** → [Vercel](https://vercel.com) (root dir `frontend`, framework preset: Vite,
  env var `VITE_API_BASE_URL` pointed at the Render backend's `/api`)
- **Database** → MongoDB Atlas free tier (M0)

Any equivalent host works the same way — the app has no vendor lock-in.

---

## API reference

| Method | Endpoint             | Description |
|--------|-----------------------|--------------|
| `POST` | `/api/logs/bulk`      | Body `{ logs: [...] }`, up to 10,000 records per request |
| `GET`  | `/api/logs`           | Paginated, filtered, sorted, searched list — see query params below |
| `GET`  | `/api/logs/facets`    | Distinct values per filterable field, powers the sidebar dropdowns |
| `GET`  | `/api/logs/stats`     | Severity counts for the current filter, powers the header signal strip |
| `GET`  | `/api/logs/:id`       | Single log by id |
| `GET`  | `/health`             | Health check |

**`GET /api/logs` query params:**

- `page`, `limit` — pagination (default `page=1`, `limit=25`, max `limit=200`)
- `sortBy` — any of `actor, role, action, resource, resourceType, ipAddress, region, severity, status, timestamp` (default `timestamp`)
- `sortOrder` — `asc` or `desc` (default `desc`)
- `search` — free-text search across actor, action, resource, ipAddress
- `dateFrom`, `dateTo` — ISO date range filter on `timestamp`
- One param per filterable field (`severity`, `status`, `action`, `resourceType`,
  `region`, `role`, `actor`, `ipAddress`) — comma-separated for multi-select,
  e.g. `severity=HIGH,CRITICAL`

All filtering, searching, sorting and pagination happen **server-side**, per
the spec — the frontend never fetches more than one page of results.

---

## Technical decisions

**Why server-side everything, not client-side filtering of a big payload.**
The spec calls for filter/sort/paginate to run server-side, and at 10,000+
records that's also the only approach that scales — shipping the whole
collection to the browser and filtering in JS would mean a multi-megabyte
payload on every page load. `AuditLog.find(filter).sort().skip().limit()`
does the work in the database instead.

**Indexing strategy.** Every field that's independently filterable
(`actor`, `action`, `resourceType`, `severity`, `status`, `timestamp`) has
its own index. There's also a compound index on `{severity, status, region}`
since those three are the most likely to be filtered together on a security
dashboard (e.g. "unresolved critical incidents in ap-south-1"), and a `$text`
index across `actor/action/resource/ipAddress` so the search box doesn't
need a separate search engine like Elasticsearch for this scale of data.

**Bulk upload uses `insertMany` with `ordered: false`.** This lets valid
records in a batch insert successfully even if a few records are malformed,
rather than the whole batch of 10,000 failing because of one bad row. The
endpoint returns a `207 Multi-Status` with counts of inserted vs. failed
records when that happens, so the caller knows exactly what landed.

**Facets are computed from real data, not hardcoded.** `GET /api/logs/facets`
runs `distinct()` on each filterable field so the sidebar dropdowns always
reflect what's actually in the database — no risk of the UI's filter options
drifting out of sync with what a bulk upload actually contained.

**Search is debounced client-side (350ms).** Typing in the search box
doesn't fire a request per keystroke; it waits for a short pause. Keeps the
API from being hammered on a large dataset while still feeling instant.

**Multi-select filters via comma-separated query params
(`severity=HIGH,CRITICAL`)** instead of repeated query keys — simpler to
build in the frontend with `URLSearchParams` and simpler to parse into a
Mongo `$in` on the backend, with no extra query-string library needed.

**Severity/status use a fixed enum in the Mongoose schema.** These are
closed sets defined by the audit-log domain (not free text), so validating
them at the schema level catches bad data on ingest rather than surfacing
inconsistent values in the dashboard later.

**Rate limiting on the bulk endpoint specifically.** The general API limiter
is generous (120 req/min) since browsing/filtering is cheap, but bulk upload
gets a tighter limit (10 req/min) since it's the most expensive write path
and the one most worth protecting from accidental hammering (e.g. a retry
loop on a flaky connection).

**Design direction.** The UI is intentionally built like a security
operations dashboard rather than a generic admin table: monospace type for
log data (IPs, timestamps, resource paths — the actual "terminal output" of
the system) paired with a plain sans-serif for UI chrome, a dark graphite
palette instead of the more common light theme, and a live "signal strip"
across the header that visualizes the severity breakdown of whatever is
currently filtered — so the one glanceable, memorable element on the page is
also functionally the most useful one for the stated audience (security
engineers triaging incidents).

---

## What I'd add with more time

- Auth (the assignment doesn't ask for it, but a real version of this tool
  would need role-gated access, since it's showing who deleted what)
- CSV export of the current filtered view
- Saved filter presets
- WebSocket push for genuinely live incoming logs, instead of manual refresh
