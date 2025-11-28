const { Pool } = require('pg');
const logger = require('./logger');

require('dotenv').config();

const pool = new Pool({
  user: 'postgres',
  password: 'root',
  host: 'localhost',
  port: 5432,
  database: 'amrutam_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on('connect', () => {
  logger.info('Database connected successfully');
});

pool.on('error', (err) => {
  logger.error('Database connection error:', err);
});

const query = (text, params) => {
  const start = Date.now();
  return pool.query(text, params)
    .then((result) => {
      const duration = Date.now() - start;
      logger.debug('Query executed', { text, duration, rows: result.rowCount });
      return result;
    })
    .catch((error) => {
      logger.error('Query error:', { text, params, error: error.message });
      throw error;
    });
};

module.exports = { query, pool };