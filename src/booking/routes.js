const express = require('express');
const bookingService = require('./service');
const { authenticateToken, authorize, validateBooking } = require('../shared/middleware');

const router = express.Router();

router.post('/', authenticateToken, authorize('patient'), validateBooking, async (req, res) => {
  try {
    const bookingData = {
      ...req.body,
      patientId: req.user.id
    };
    const booking = await bookingService.createBooking(bookingData);
    res.status(201).json(booking);
  } catch (error) {
    if (error.message.includes('not available')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;