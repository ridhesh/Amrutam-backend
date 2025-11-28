const express = require('express');
const searchService = require('./service');
const { authenticateToken } = require('../shared/middleware');

const router = express.Router();

router.get('/doctors', authenticateToken, async (req, res) => {
  try {
    const { 
      specialization, 
      name, 
      availabilityDate, 
      city,
      page = 1, 
      limit = 10 
    } = req.query;

    const filters = {
      specialization,
      name,
      availabilityDate,
      city
    };

    const result = await searchService.searchDoctors(
      filters, 
      parseInt(page), 
      parseInt(limit)
    );
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/doctors/:id/availability', authenticateToken, async (req, res) => {
  try {
    const { date } = req.query;
    const availability = await searchService.getDoctorAvailability(req.params.id, date);
    res.json(availability);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/doctors/:id', authenticateToken, async (req, res) => {
  try {
    const doctor = await searchService.getDoctorDetails(req.params.id);
    res.json(doctor);
  } catch (error) {
    if (error.message.includes('not found')) {
      return res.status(404).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;