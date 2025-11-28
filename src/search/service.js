const { query } = require('../shared/database');
const logger = require('../shared/logger');

class SearchService {
  async searchDoctors(filters, page = 1, limit = 10) {
    const {
      specialization,
      name,
      availabilityDate,
      city
    } = filters;

    let whereConditions = ['u.role = $1', 'u.is_verified = true'];
    let params = ['doctor'];
    let paramCount = 1;

    if (specialization) {
      paramCount++;
      whereConditions.push(`p.specialization ILIKE $${paramCount}`);
      params.push(`%${specialization}%`);
    }

    if (name) {
      paramCount++;
      whereConditions.push(`(p.first_name ILIKE $${paramCount} OR p.last_name ILIKE $${paramCount})`);
      params.push(`%${name}%`);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const countQuery = `
      SELECT COUNT(*) as total
      FROM users u
      JOIN profiles p ON u.id = p.user_id
      ${whereClause}
    `;

    const countResult = await query(countQuery, params);
    const total = parseInt(countResult.rows[0].total);

    const offset = (page - 1) * limit;
    paramCount++;
    params.push(limit);
    paramCount++;
    params.push(offset);

    const searchQuery = `
      SELECT 
        u.id,
        p.first_name,
        p.last_name,
        p.specialization,
        p.experience_years,
        p.qualifications,
        p.bio,
        p.phone,
        (
          SELECT COUNT(*) 
          FROM availability_slots a 
          WHERE a.doctor_id = u.id 
          AND a.status = 'available' 
          AND a.slot_start > NOW()
        ) as available_slots_count
      FROM users u
      JOIN profiles p ON u.id = p.user_id
      ${whereClause}
      ORDER BY p.experience_years DESC, p.first_name ASC
      LIMIT $${paramCount - 1} OFFSET $${paramCount}
    `;

    const result = await query(searchQuery, params);

    logger.info('Doctor search performed', { filters, page, limit, total });

    return {
      doctors: result.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async getDoctorAvailability(doctorId, date) {
    const result = await query(
      `SELECT id, slot_start, slot_end, status
       FROM availability_slots 
       WHERE doctor_id = $1 
       AND DATE(slot_start) = $2 
       AND status = 'available'
       AND slot_start > NOW()
       ORDER BY slot_start`,
      [doctorId, date]
    );

    return result.rows;
  }

  async getDoctorDetails(doctorId) {
    const result = await query(
      `SELECT 
        u.id,
        u.email,
        u.is_verified,
        u.created_at,
        p.first_name,
        p.last_name,
        p.specialization,
        p.qualifications,
        p.experience_years,
        p.bio,
        p.phone,
        p.date_of_birth,
        p.gender,
        p.address
       FROM users u
       JOIN profiles p ON u.id = p.user_id
       WHERE u.id = $1 AND u.role = 'doctor'`,
      [doctorId]
    );

    if (result.rows.length === 0) {
      throw new Error('Doctor not found');
    }

    return result.rows[0];
  }
}

module.exports = new SearchService();