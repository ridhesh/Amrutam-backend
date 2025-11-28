@echo off
echo Creating all remaining files...

REM Create booking service
(
echo const { pool } = require('../shared/database');
echo const getAvailableSlots = async (doctorId, date) => {
echo   const result = await pool.query('SELECT s.*, p.first_name, p.last_name FROM availability_slots s JOIN users u ON s.doctor_id = u.id JOIN profiles p ON u.id = p.user_id WHERE s.doctor_id = $1 AND s.slot_start::date = $2 AND s.status = ''available'' ORDER BY s.slot_start', [doctorId, date]);
echo   return result.rows;
echo };
echo const bookConsultation = async (patientId, slotId, symptoms) => {
echo   const client = await pool.connect();
echo   try {
echo     await client.query('BEGIN');
echo     const slot = await client.query('SELECT * FROM availability_slots WHERE id = $1 AND status = $2 FOR UPDATE', [slotId, 'available']);
echo     if (slot.rows.length === 0) throw new Error('Slot not available');
echo     await client.query('UPDATE availability_slots SET status = $1 WHERE id = $2', ['booked', slotId]);
echo     const consultation = await client.query('INSERT INTO consultations (patient_id, doctor_id, slot_id, symptoms, consultation_date) VALUES ($1, $2, $3, $4, $5) RETURNING *', [patientId, slot.rows[0].doctor_id, slotId, symptoms, slot.rows[0].slot_start]);
echo     await client.query('INSERT INTO audit_logs (user_id, action, resource_type, resource_id) VALUES ($1, $2, $3, $4)', [patientId, 'BOOK_CONSULTATION', 'consultation', consultation.rows[0].id]);
echo     await client.query('COMMIT');
echo     return consultation.rows[0];
echo   } catch (e) { await client.query('ROLLBACK'); throw e; }
echo   finally { client.release(); }
echo };
echo const cancelBooking = async (id, userId, role) => {
echo   const client = await pool.connect();
echo   try {
echo     await client.query('BEGIN');
echo     const c = await client.query('SELECT * FROM consultations WHERE id = $1', [id]);
echo     if (c.rows.length === 0) throw new Error('Not found');
echo     if (role !== 'admin' && c.rows[0].patient_id !== userId) throw new Error('Not authorized');
echo     await client.query('UPDATE consultations SET status = $1 WHERE id = $2', ['cancelled', id]);
echo     await client.query('UPDATE availability_slots SET status = $1 WHERE id = $2', ['available', c.rows[0].slot_id]);
echo     await client.query('COMMIT');
echo     return { message: 'Cancelled successfully' };
echo   } catch (e) { await client.query('ROLLBACK'); throw e; }
echo   finally { client.release(); }
echo };
echo module.exports = { getAvailableSlots, bookConsultation, cancelBooking };
) > src\booking\service.js
