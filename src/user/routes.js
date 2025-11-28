const express = require('express');
const { authenticateToken } = require('../shared/middleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/profile', (req, res) => {
  res.json({ 
    message: 'User profile route working',
    user: req.user 
  });
});

module.exports = router;