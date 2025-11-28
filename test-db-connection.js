require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
});

async function testConnection() {
  try {
    const client = await pool.connect();
    console.log('Database connected successfully!');

    const result = await client.query('SELECT COUNT(*) as user_count FROM users');
    console.log('Total users in database: ' + result.rows[0].user_count);

    client.release();
    process.exit(0);
  } catch (error) {
    console.error('Database connection failed:', error.message);
    process.exit(1);
  }
}

testConnection();
