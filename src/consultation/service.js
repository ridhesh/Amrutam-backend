const { query } = require('../shared/database');
const logger = require('../shared/logger');

class ConsultationService {
  async getConsultations(userId, userRole, status = null) {
    let queryStr, params;

    if (userRole === 'patient') {
      queryStr = `
        SELECT c.*, 
               d.first_name as doctor_first_name, d.last_name as doctor_last_name,
               p.specialization, a.slot_start, a.slot_end
        FROM consultations c
        JOIN users doc ON c.doctor_id = doc.id
        JOIN profiles d ON doc.id = d.user_id
        JOIN profiles p ON doc.id = p.user_id
        JOIN availability_slots a ON c.slot_id = a.id
        WHERE c.patient_id = $1
        ${status ? 'AND c.status = $2' : ''}
        ORDER BY a.slot_start DESC
      `;
      params = status ? [userId, status] : [userId];
    } else if (userRole === 'doctor') {
      queryStr = `
        SELECT c.*, 
               p.first_name as patient_first_name, p.last_name as patient_last_name,
               a.slot_start, a.slot_end
        FROM consultations c
        JOIN users pt ON c.patient_id = pt.id
        JOIN profiles p ON pt.id = p.user_id
        JOIN availability_slots a ON c.slot_id = a.id
        WHERE c.doctor_id = $1
        ${status ? 'AND c.status = $2' : ''}
        ORDER BY a.slot_start DESC
      `;
      params = status ? [userId, status] : [userId];
    } else {
      throw new Error('Invalid user role');
    }

    const result = await query(queryStr, params);
    return result.rows;
  }

  async updateConsultationStatus(consultationId, status, doctorId) {
    const validStatuses = ['scheduled', 'in-progress', 'completed', 'cancelled', 'no-show'];
    
    if (!validStatuses.includes(status)) {
      throw new Error('Invalid consultation status');
    }

    const result = await query(
      `UPDATE consultations 
       SET status = $1, updated_at = NOW() 
       WHERE id = $2 AND doctor_id = $3
       RETURNING id, status, patient_id, doctor_id`,
      [status, consultationId, doctorId]
    );

    if (result.rows.length === 0) {
      throw new Error('Consultation not found or not authorized');
    }

    logger.info('Consultation status updated', { consultationId, status, doctorId });
    return result.rows[0];
  }

  async addPrescription(consultationId, prescriptionData, doctorId) {
    const { medications, diagnosis, notes } = prescriptionData;

    const consultationResult = await query(
      'SELECT id, doctor_id FROM consultations WHERE id = $1',
      [consultationId]
    );

    if (consultationResult.rows.length === 0) {
      throw new Error('Consultation not found');
    }

    if (consultationResult.rows[0].doctor_id !== doctorId) {
      throw new Error('Not authorized to add prescription for this consultation');
    }

    const client = await require('../shared/database').pool.connect();
    
    try {
      await client.query('BEGIN');

      for (const medication of medications) {
        await client.query(
          `INSERT INTO prescriptions (consultation_id, medication_name, dosage, frequency, duration, instructions) 
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [consultationId, medication.name, medication.dosage, medication.frequency, medication.duration, medication.instructions]
        );
      }

      await client.query(
        'UPDATE consultations SET diagnosis = $1, notes = $2, updated_at = NOW() WHERE id = $3',
        [diagnosis, notes, consultationId]
      );

      await this.updateConsultationStatus(consultationId, 'completed', doctorId);

      await client.query('COMMIT');

      logger.info('Prescription added', { consultationId, doctorId });
      return { message: 'Prescription added successfully' };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async getConsultationDetails(consultationId, userId, userRole) {
    const queryStr = `
      SELECT c.*, 
             pat_prof.first_name as patient_first_name, pat_prof.last_name as patient_last_name,
             doc_prof.first_name as doctor_first_name, doc_prof.last_name as doctor_last_name,
             doc_prof.specialization, a.slot_start, a.slot_end
      FROM consultations c
      JOIN users pat ON c.patient_id = pat.id
      JOIN profiles pat_prof ON pat.id = pat_prof.user_id
      JOIN users doc ON c.doctor_id = doc.id
      JOIN profiles doc_prof ON doc.id = doc_prof.user_id
      JOIN availability_slots a ON c.slot_id = a.id
      WHERE c.id = $1
    `;

    const result = await query(queryStr, [consultationId]);

    if (result.rows.length === 0) {
      throw new Error('Consultation not found');
    }

    const consultation = result.rows[0];

    if (userRole === 'patient' && consultation.patient_id !== userId) {
      throw new Error('Not authorized to view this consultation');
    }

    if (userRole === 'doctor' && consultation.doctor_id !== userId) {
      throw new Error('Not authorized to view this consultation');
    }

    const prescriptions = await query(
      'SELECT * FROM prescriptions WHERE consultation_id = $1',
      [consultationId]
    );

    consultation.prescriptions = prescriptions.rows;
    return consultation;
  }
}

module.exports = new ConsultationService();