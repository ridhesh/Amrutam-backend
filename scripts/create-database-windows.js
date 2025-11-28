const { execSync } = require('child_process');
const fs = require('fs');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function createDatabaseWindows() {
  console.log('🗄️  Windows Database Setup Helper\n');
  
  console.log('This script will help you:');
  console.log('1. Find PostgreSQL installation');
  console.log('2. Create the amrutam_db database');
  console.log('3. Test the connection\n');
  
  // Find PostgreSQL installation
  const possiblePaths = [
    'C:\\Program Files\\PostgreSQL\\15\\bin\\psql.exe',
    'C:\\Program Files\\PostgreSQL\\14\\bin\\psql.exe',
    'C:\\Program Files\\PostgreSQL\\13\\bin\\psql.exe',
    'C:\\Program Files\\PostgreSQL\\12\\bin\\psql.exe'
  ];
  
  let psqlPath = '';
  for (const path of possiblePaths) {
    if (fs.existsSync(path)) {
      psqlPath = path;
      console.log(`✅ Found PostgreSQL at: ${path}`);
      break;
    }
  }
  
  if (!psqlPath) {
    console.log('❌ PostgreSQL not found. Please install PostgreSQL first.');
    console.log('💡 Download from: https://www.postgresql.org/download/windows/');
    rl.close();
    return;
  }
  
  const username = await question('Enter PostgreSQL username (default: postgres): ') || 'postgres';
  const password = await question('Enter PostgreSQL password: ');
  
  if (!password) {
    console.log('❌ Password is required!');
    rl.close();
    return;
  }
  
  try {
    console.log('\n🔧 Creating database...');
    
    // Set password for this session
    process.env.PGPASSWORD = password;
    
    // Check if database exists
    try {
      execSync(`"${psqlPath}" -U ${username} -l`, { stdio: 'pipe' });
      console.log('✅ Connected to PostgreSQL successfully');
    } catch (error) {
      console.log('❌ Cannot connect to PostgreSQL. Check username/password.');
      rl.close();
      return;
    }
    
    // Create database
    try {
      execSync(`"${psqlPath}" -U ${username} -c "CREATE DATABASE amrutam_db;"`, { stdio: 'pipe' });
      console.log('✅ Database "amrutam_db" created successfully');
    } catch (error) {
      console.log('⚠️  Database might already exist (this is ok)');
    }
    
    // Update .env file
    const envContent = `NODE_ENV=development
DATABASE_URL=postgresql://${username}:${password}@localhost:5432/amrutam_db
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
PORT=3000
LOG_LEVEL=info
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100`;
    
    fs.writeFileSync('.env', envContent);
    console.log('✅ .env file updated with database credentials');
    
    console.log('\n🎉 Database setup completed!');
    console.log('💡 You can now run: npm run setup:db');
    
  } catch (error) {
    console.log('❌ Error:', error.message);
  } finally {
    // Clear password from environment
    delete process.env.PGPASSWORD;
    rl.close();
  }
}

createDatabaseWindows();