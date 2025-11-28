const express = require('express');
const { authenticateToken, authorize } = require('../shared/middleware');

const router = express.Router();

router.use(authenticateToken, authorize('admin'));

router.get('/stats', (req, res) => {
  res.json({ message: 'Admin routes working' });
});

module.exports = router;