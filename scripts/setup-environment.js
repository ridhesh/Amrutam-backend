const fs = require('fs');
const readline = require('readline');
const { execSync } = require('child_process');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function setupEnvironment() {
  console.log('🚀 Amrutam Telemedicine Environment Setup\n');
  
  try {
    if (!fs.existsSync('.env.example')) {
      console.log('❌ .env.example file not found. Creating one...');
      createEnvExample();
    }

    const envTemplate = fs.readFileSync('.env.example', 'utf8');
    let envContent = envTemplate;
    
    console.log('📝 Please provide the following configuration:\n');
    
    const dbHost = await question('Database host (localhost): ') || 'localhost';
    const dbPort = await question('Database port (5432): ') || '5432';
    const dbName = await question('Database name (amrutam_db): ') || 'amrutam_db';
    const dbUser = await question('Database username: ');
    
    if (!dbUser) {
      console.log('❌ Database username is required!');
      rl.close();
      return;
    }
    
    const dbPassword = await question('Database password: ');
    
    if (!dbPassword) {
      console.log('❌ Database password is required!');
      rl.close();
      return;
    }
    
    let jwtSecret = await question('JWT Secret (press enter to generate random): ');
    
    if (!jwtSecret) {
      jwtSecret = generateRandomSecret(32);
      console.log(`🔐 Generated JWT Secret: ${jwtSecret}`);
    } else if (jwtSecret.length < 32) {
      console.log('⚠️  JWT Secret should be at least 32 characters for security');
      const confirm = await question('Continue with short secret? (y/N): ');
      if (confirm.toLowerCase() !== 'y') {
        rl.close();
        return;
      }
    }
    
    const nodeEnv = await question('Environment (development/production): ') || 'development';
    const port = await question('Server port (3000): ') || '3000';
    const logLevel = await question('Log level (info): ') || 'info';

    const databaseUrl = `postgresql://${dbUser}:${dbPassword}@${dbHost}:${dbPort}/${dbName}`;
    
    envContent = envContent.replace('${NODE_ENV}', nodeEnv);
    envContent = envContent.replace('${DATABASE_URL}', databaseUrl);
    envContent = envContent.replace('${JWT_SECRET}', jwtSecret);
    envContent = envContent.replace('${PORT}', port);
    envContent = envContent.replace('${LOG_LEVEL}', logLevel);

    fs.writeFileSync('.env', envContent);
    console.log('\n✅ .env file created successfully!');

    console.log('\n📦 Installing dependencies...');
    try {
      execSync('npm install', { stdio: 'inherit' });
      console.log('✅ Dependencies installed successfully!');
    } catch (error) {
      console.log('⚠️  Dependency installation had issues, but continuing...');
    }

    console.log('\n🎯 Setup completed!');
    console.log('\n📋 Next steps:');
    console.log('1. Ensure PostgreSQL is running and database exists');
    console.log('2. Run: npm run setup:db (to create database tables)');
    console.log('3. Run: npm run dev (to start development server)');
    console.log('4. Access: http://localhost:' + port + '/health');
    console.log('5. API Docs: http://localhost:' + port + '/api-docs');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
  } finally {
    rl.close();
  }
}

function generateRandomSecret(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function createEnvExample() {
  const envExample = `NODE_ENV=development
DATABASE_URL=postgresql://username:password@localhost:5432/amrutam_db
JWT_SECRET=your-super-secret-jwt-key-change-in-production
PORT=3000
LOG_LEVEL=info
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
`;
  fs.writeFileSync('.env.example', envExample);
  console.log('✅ Created .env.example file');
}

setupEnvironment();