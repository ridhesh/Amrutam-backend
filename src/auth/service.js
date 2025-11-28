const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../shared/database');
const logger = require('../shared/logger');

class AuthService {
  async registerUser(userData) {
    const { email, password, role, firstName, lastName } = userData;

    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      throw new Error('User already exists with this email');
    }

    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    const client = await require('../shared/database').pool.connect();
    
    try {
      await client.query('BEGIN');

      const userResult = await client.query(
        `INSERT INTO users (email, password_hash, role, is_verified) 
         VALUES ($1, $2, $3, $4) 
         RETURNING id, email, role, is_verified, created_at`,
        [email, hashedPassword, role, role === 'doctor' ? false : true]
      );

      const user = userResult.rows[0];

      await client.query(
        `INSERT INTO profiles (user_id, first_name, last_name) 
         VALUES ($1, $2, $3)`,
        [user.id, firstName, lastName]
      );

      await client.query('COMMIT');

      logger.info('User registered successfully', { userId: user.id, email });
      
      return {
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.is_verified,
        firstName: firstName,
        lastName: lastName
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async loginUser(email, password) {
    const result = await query(
      `SELECT u.id, u.email, u.password_hash, u.role, u.is_verified, 
              p.first_name, p.last_name 
       FROM users u 
       LEFT JOIN profiles p ON u.id = p.user_id 
       WHERE u.email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      throw new Error('Invalid credentials');
    }

    const user = result.rows[0];

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    logger.info('User logged in successfully', { userId: user.id, email });
    
    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        isVerified: user.is_verified,
        firstName: user.first_name,
        lastName: user.last_name
      }
    };
  }

  async getUserById(userId) {
    const result = await query(
      `SELECT u.id, u.email, u.role, u.is_verified, u.created_at,
              p.first_name, p.last_name, p.phone, p.date_of_birth, 
              p.gender, p.address, p.specialization, p.qualifications,
              p.experience_years, p.bio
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
}

module.exports = new AuthService();