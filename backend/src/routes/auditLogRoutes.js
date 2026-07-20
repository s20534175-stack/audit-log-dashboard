const express = require('express');
const { bulkUpload, listLogs, getFacets, getLogById, getStats } = require('../controllers/auditLogController');

const router = express.Router();

router.post('/bulk', bulkUpload);
router.get('/facets', getFacets);
router.get('/stats', getStats);
router.get('/:id', getLogById);
router.get('/', listLogs);

module.exports = router;
