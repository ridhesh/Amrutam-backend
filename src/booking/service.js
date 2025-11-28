const { query } = require('../shared/database');
const logger = require('../shared/logger');

class BookingService {
  async createBooking(bookingData) {
    const { slotId, patientId, symptoms } = bookingData;

    const slotResult = await query(
      `SELECT id, doctor_id, slot_start, slot_end 
       FROM availability_slots 
       WHERE id = $1 AND status = 'available' AND slot_start > NOW()`,
      [slotId]
    );

    if (slotResult.rows.length === 0) {
      throw new Error('Slot not available or not found');
    }

    const slot = slotResult.rows[0];

    const client = await require('../shared/database').pool.connect();
    
    try {
      await client.query('BEGIN');

      const consultationResult = await client.query(
        `INSERT INTO consultations (patient_id, doctor_id, slot_id, symptoms, consultation_date, status) 
         VALUES ($1, $2, $3, $4, $5, 'scheduled') 
         RETURNING id, patient_id, doctor_id, slot_id, symptoms, status, consultation_date`,
        [patientId, slot.doctor_id, slotId, symptoms, slot.slot_start]
      );

      await client.query(
        `UPDATE availability_slots SET status = 'booked' WHERE id = $1`,
        [slotId]
      );

      await client.query('COMMIT');

      logger.info('Booking created successfully', { 
        bookingId: consultationResult.rows[0].id, 
        patientId, 
        doctorId: slot.doctor_id 
      });

      return consultationResult.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = new BookingService();