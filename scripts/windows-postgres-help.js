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

async function windowsPostgresHelp() {
  console.log('🪟 Windows PostgreSQL Troubleshooting Helper\n');
  
  console.log('1. Checking PostgreSQL service...');
  try {
    execSync('sc query postgresql', { stdio: 'ignore' });
    console.log('✅ PostgreSQL service found');
  } catch (error) {
    console.log('❌ PostgreSQL service not found or not named "postgresql"');
  }

  console.log('\n2. Common PostgreSQL service names on Windows:');
  console.log('   - postgresql-x64-15');
  console.log('   - postgresql-15');
  console.log('   - PostgreSQL');
  
  console.log('\n3. Try these commands in Command Prompt (as Administrator):');
  console.log('   - net start postgresql-x64-15');
  console.log('   - net start postgresql-15'); 
  console.log('   - net start PostgreSQL');
  
  console.log('\n4. To check all services:');
  console.log('   - sc query type= service state= all | find "POSTGRES"');
  
  const serviceName = await question('\nEnter your PostgreSQL service name (or press enter to skip): ');
  
  if (serviceName) {
    try {
      console.log(`\nAttempting to start ${serviceName}...`);
      execSync(`net start "${serviceName}"`, { stdio: 'inherit' });
      console.log('✅ Service started successfully!');
    } catch (error) {
      console.log('❌ Failed to start service. It might already be running or name is incorrect.');
    }
  }

  console.log('\n5. Manual database creation:');
  console.log('   - Open pgAdmin or psql');
  console.log('   - Create database: CREATE DATABASE amrutam_db;');
  console.log('   - Or use command: createdb amrutam_db');
  
  console.log('\n6. Update your .env file with correct credentials:');
  console.log('   DATABASE_URL=postgresql://username:password@localhost:5432/amrutam_db');
  
  rl.close();
}

windowsPostgresHelp();  