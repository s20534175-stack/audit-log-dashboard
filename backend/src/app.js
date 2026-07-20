const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const auditLogRoutes = require('./routes/auditLogRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Bulk uploads of 10,000 records need a generous body limit.
app.use(express.json({ limit: '25mb' }));

// General API rate limit; bulk upload gets its own tighter limit since
// it's the most expensive endpoint.
const generalLimiter = rateLimit({ windowMs: 60 * 1000, max: 120 });
const bulkLimiter = rateLimit({ windowMs: 60 * 1000, max: 10 });
app.use('/api/', generalLimiter);
app.use('/api/logs/bulk', bulkLimiter);

app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.use('/api/logs', auditLogRoutes);

app.use((req, res) => res.status(404).json({ error: 'Route not found.' }));
app.use(errorHandler);

module.exports = app;
