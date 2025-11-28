const { Pool } = require('pg');
require('dotenv').config();

async function checkDatabase() {
  console.log('🔍 Checking database connection...\n');
  
  if (!process.env.DATABASE_URL) {
    console.log('❌ DATABASE_URL not found in .env file');
    console.log('💡 Run: npm run setup:env');
    return false;
  }

  console.log('📊 Database URL:', process.env.DATABASE_URL.replace(/:[^:]*@/, ':****@'));
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });

  try {
    const client = await pool.connect();
    console.log('✅ Database connection successful!');
    
    // Check if database exists and has tables
    const result = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      LIMIT 1
    `);
    
    if (result.rows.length > 0) {
      console.log('✅ Database tables exist');
    } else {
      console.log('⚠️  No tables found. Run: npm run setup:db');
    }
    
    client.release();
    return true;
    
  } catch (error) {
    console.log('❌ Database connection failed:', error.message);
    console.log('\n💡 Troubleshooting steps:');
    console.log('1. Ensure PostgreSQL is running');
    console.log('2. Check if database "amrutam_db" exists');
    console.log('3. Verify username/password in .env file');
    console.log('4. Check if PostgreSQL service is started');
    console.log('\n🔧 Common solutions:');
    console.log('- Start PostgreSQL: net start postgresql');
    console.log('- Create database: createdb amrutam_db');
    console.log('- Update .env file with correct credentials');
    return false;
  } finally {
    await pool.end();
  }
}

checkDatabase().then(success => {
  process.exit(success ? 0 : 1);
});