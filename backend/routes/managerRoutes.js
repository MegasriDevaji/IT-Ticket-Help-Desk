const express = require('express');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { dashboard } = require('../controllers/managerController');

const router = express.Router();

router.get('/dashboard', authenticate, authorize('manager'), dashboard);

module.exports = router;
