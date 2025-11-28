const { execSync, spawn } = require('child_process');
const fs = require('fs');
const { Pool } = require('pg');
require('dotenv').config();

console.log('🚀 Starting Amrutam Telemedicine Development Server...\n');

async function checkRequirements() {
  console.log('🔍 Checking requirements...');
  
  try {
    const nodeVersion = execSync('node --version').toString().trim();
    console.log(`✅ Node.js: ${nodeVersion}`);
    
    const npmVersion = execSync('npm --version').toString().trim();
    console.log(`✅ npm: ${npmVersion}`);
    
    if (!fs.existsSync('.env')) {
      console.log('❌ .env file not found.');
      console.log('💡 Run: npm run setup:env');
      return false;
    }
    
    console.log('✅ .env file found');
    return true;
    
  } catch (error) {
    console.log('❌ Node.js is not installed or not in PATH');
    return false;
  }
}

async function checkDatabase() {
  console.log('\n🔍 Checking database connection...');
  
  if (!process.env.DATABASE_URL) {
    console.log('❌ DATABASE_URL not found in .env file');
    return false;
  }

  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });

  try {
    const client = await pool.connect();
    console.log('✅ Database connection successful');
    client.release();
    return true;
  } catch (error) {
    console.log('❌ Database connection failed:', error.message);
    console.log('\n💡 Quick fix: Run the database check script:');
    console.log('   node scripts/check-database.js');
    return false;
  } finally {
    await pool.end();
  }
}

function startServer() {
  console.log('\n🎯 Starting development server...');
  console.log('📝 Server will restart on file changes');
  console.log('📍 Health check: http://localhost:3000/health');
  console.log('📚 API docs: http://localhost:3000/api-docs');
  console.log('\n⏹️  Press Ctrl+C to stop the server\n');
  
  const nodemon = spawn('npx', ['nodemon', 'src/server.js'], {
    stdio: 'inherit',
    shell: true
  });

  nodemon.on('close', (code) => {
    console.log(`Server stopped with code ${code}`);
  });
}

async function main() {
  if (!await checkRequirements()) {
    console.log('\n❌ Cannot start server. Please fix the issues above.');
    process.exit(1);
  }

  if (!await checkDatabase()) {
    console.log('\n❌ Database connection failed.');
    console.log('\n🔧 Try these solutions:');
    console.log('1. Run database check: node scripts/check-database.js');
    console.log('2. Setup database: npm run setup:db');
    console.log('3. Check PostgreSQL service: net start postgresql');
    console.log('4. Create database manually: createdb amrutam_db');
    
    const readline = require('readline');
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    rl.question('\nDo you want to try starting server anyway? (y/N): ', (answer) => {
      rl.close();
      if (answer.toLowerCase() === 'y') {
        console.log('⚠️  Starting server without database connection...');
        startServer();
      } else {
        process.exit(1);
      }
    });
  } else {
    startServer();
  }
}

main();