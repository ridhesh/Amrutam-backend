const express = require('express');
const consultationService = require('./service');
const { authenticateToken, authorize } = require('../shared/middleware');

const router = express.Router();

router.get('/', authenticateToken, authorize('patient', 'doctor'), async (req, res) => {
  try {
    const { status } = req.query;
    const consultations = await consultationService.getConsultations(
      req.user.id, 
      req.user.role, 
      status
    );
    res.json(consultations);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', authenticateToken, authorize('patient', 'doctor'), async (req, res) => {
  try {
    const consultation = await consultationService.getConsultationDetails(
      req.params.id, 
      req.user.id, 
      req.user.role
    );
    res.json(consultation);
  } catch (error) {
    if (error.message.includes('not found') || error.message.includes('not authorized')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id/status', authenticateToken, authorize('doctor'), async (req, res) => {
  try {
    const { status } = req.body;
    const result = await consultationService.updateConsultationStatus(
      req.params.id, 
      status, 
      req.user.id
    );
    res.json(result);
  } catch (error) {
    if (error.message.includes('Invalid') || error.message.includes('not found')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/prescription', authenticateToken, authorize('doctor'), async (req, res) => {
  try {
    const result = await consultationService.addPrescription(
      req.params.id,
      req.body,
      req.user.id
    );
    res.status(201).json(result);
  } catch (error) {
    if (error.message.includes('not found') || error.message.includes('not authorized')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;