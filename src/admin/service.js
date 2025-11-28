const { query } = require('../shared/database');
const logger = require('../shared/logger');

class AdminService {
  async getSystemStats() {
    const [
      usersCount,
      doctorsCount,
      patientsCount,
      consultationsCount,
      revenueResult
    ] = await Promise.all([
      query('SELECT COUNT(*) as count FROM users'),
      query('SELECT COUNT(*) as count FROM users WHERE role = $1', ['doctor']),
      query('SELECT COUNT(*) as count FROM users WHERE role = $1', ['patient']),
      query(`SELECT COUNT(*) as count FROM consultations 
             WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'`),
      query(`SELECT COALESCE(SUM(amount), 0) as revenue FROM payments 
             WHERE status = 'completed' 
             AND created_at >= CURRENT_DATE - INTERVAL '30 days'`)
    ]);

    return {
      totalUsers: parseInt(usersCount.rows[0].count),
      totalDoctors: parseInt(doctorsCount.rows[0].count),
      totalPatients: parseInt(patientsCount.rows[0].count),
      monthlyConsultations: parseInt(consultationsCount.rows[0].count),
      monthlyRevenue: parseFloat(revenueResult.rows[0].revenue)
    };
  }

  async getConsultationAnalytics(timeRange = '30 days') {
    const result = await query(
      `SELECT 
        DATE(created_at) as date,
        COUNT(*) as consultations,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled
       FROM consultations 
       WHERE created_at >= CURRENT_DATE - INTERVAL '${timeRange}'
       GROUP BY DATE(created_at)
       ORDER BY date`
    );

    return result.rows;
  }

  async getUserRegistrationsAnalytics(timeRange = '30 days') {
    const result = await query(
      `SELECT 
        DATE(created_at) as date,
        role,
        COUNT(*) as registrations
       FROM users 
       WHERE created_at >= CURRENT_DATE - INTERVAL '${timeRange}'
       GROUP BY DATE(created_at), role
       ORDER BY date, role`
    );

    return result.rows;
  }

  async getDoctorVerificationRequests() {
    const result = await query(
      `SELECT 
        u.id,
        p.first_name,
        p.last_name,
        u.email,
        p.specialization,
        p.qualifications,
        p.experience_years,
        u.is_verified,
        u.created_at
       FROM users u
       JOIN profiles p ON u.id = p.user_id
       WHERE u.role = 'doctor' AND u.is_verified = false
       ORDER BY u.created_at`
    );

    return result.rows;
  }

  async verifyDoctor(doctorId, status, adminId) {
    const result = await query(
      `UPDATE users 
       SET is_verified = $1, updated_at = NOW()
       WHERE id = $2 AND role = 'doctor'
       RETURNING id, is_verified`,
      [status, doctorId]
    );

    if (result.rows.length === 0) {
      throw new Error('Doctor not found');
    }

    await query(
      `INSERT INTO audit_logs (user_id, action, resource_type, resource_id, new_values)
       VALUES ($1, $2, $3, $4, $5)`,
      [adminId, 'DOCTOR_VERIFICATION', 'user', doctorId, { verified: status }]
    );

    logger.info('Doctor verification status updated', { 
      doctorId, 
      status, 
      adminId 
    });

    return result.rows[0];
  }

  async getAuditLogs(page = 1, limit = 50) {
    const offset = (page - 1) * limit;

    const [logsResult, countResult] = await Promise.all([
      query(
        `SELECT al.*, u.email, p.first_name, p.last_name
         FROM audit_logs al
         LEFT JOIN users u ON al.user_id = u.id
         LEFT JOIN profiles p ON u.id = p.user_id
         ORDER BY al.created_at DESC 
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      ),
      query('SELECT COUNT(*) as total FROM audit_logs')
    ]);

    return {
      logs: logsResult.rows,
      pagination: {
        page,
        limit,
        total: parseInt(countResult.rows[0].total),
        totalPages: Math.ceil(parseInt(countResult.rows[0].total) / limit)
      }
    };
  }
}

module.exports = new AdminService();