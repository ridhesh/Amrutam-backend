const { query } = require('../shared/database');
const logger = require('../shared/logger');

class UserService {
  async getUserProfile(userId) {
    const result = await query(
      `SELECT 
        u.id, u.email, u.role, u.is_verified, u.mfa_enabled, u.created_at, u.updated_at,
        p.first_name, p.last_name, p.phone, p.date_of_birth, p.gender, p.address,
        p.specialization, p.qualifications, p.experience_years, p.bio
       FROM users u
       LEFT JOIN profiles p ON u.id = p.user_id
       WHERE u.id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    return result.rows[0];
  }

  async updateUserProfile(userId, updateData) {
    const { firstName, lastName, phone, dateOfBirth, gender, address, specialization, qualifications, experienceYears, bio } = updateData;

    const client = await require('../shared/database').pool.connect();
    
    try {
      await client.query('BEGIN');

      await client.query(
        `UPDATE users SET updated_at = NOW() WHERE id = $1`,
        [userId]
      );

      const profileResult = await client.query(
        `UPDATE profiles 
         SET first_name = $1, last_name = $2, phone = $3, date_of_birth = $4, 
             gender = $5, address = $6, specialization = $7, qualifications = $8,
             experience_years = $9, bio = $10, updated_at = NOW()
         WHERE user_id = $11
         RETURNING *`,
        [firstName, lastName, phone, dateOfBirth, gender, address, specialization, qualifications, experienceYears, bio, userId]
      );

      if (profileResult.rows.length === 0) {
        throw new Error('Profile not found');
      }

      await client.query('COMMIT');

      logger.info('User profile updated', { userId });
      return await this.getUserProfile(userId);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async changePassword(userId, currentPassword, newPassword) {
    const userResult = await query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (userResult.rows.length === 0) {
      throw new Error('User not found');
    }

    const isValid = await require('bcryptjs').compare(currentPassword, userResult.rows[0].password_hash);
    if (!isValid) {
      throw new Error('Current password is incorrect');
    }

    const hashedPassword = await require('bcryptjs').hash(newPassword, 12);

    await query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [hashedPassword, userId]
    );

    logger.info('Password changed successfully', { userId });
    return { message: 'Password changed successfully' };
  }

  async updateMFASettings(userId, mfaEnabled, mfaSecret = null) {
    const result = await query(
      `UPDATE users 
       SET mfa_enabled = $1, mfa_secret = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING mfa_enabled`,
      [mfaEnabled, mfaSecret, userId]
    );

    if (result.rows.length === 0) {
      throw new Error('User not found');
    }

    logger.info('MFA settings updated', { userId, mfaEnabled });
    return { mfaEnabled: result.rows[0].mfa_enabled };
  }
}

module.exports = new UserService();