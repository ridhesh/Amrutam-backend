const { execSync } = require('child_process');
const fs = require('fs');

console.log('🔍 Checking PostgreSQL Installation...\n');

function checkPostgreSQL() {
  console.log('1. Checking if PostgreSQL is installed...');
  
  try {
    // Check common PostgreSQL installation paths on Windows
    const possiblePaths = [
      'C:\\Program Files\\PostgreSQL\\15\\bin\\psql.exe',
      'C:\\Program Files\\PostgreSQL\\14\\bin\\psql.exe',
      'C:\\Program Files\\PostgreSQL\\13\\bin\\psql.exe',
      'C:\\Program Files\\PostgreSQL\\12\\bin\\psql.exe'
    ];
    
    let postgresInstalled = false;
    let postgresPath = '';
    
    for (const path of possiblePaths) {
      if (fs.existsSync(path)) {
        postgresInstalled = true;
        postgresPath = path;
        console.log(`✅ PostgreSQL found at: ${path}`);
        break;
      }
    }
    
    if (!postgresInstalled) {
      console.log('❌ PostgreSQL not found in common installation directories');
      console.log('\n💡 PostgreSQL might not be installed or installed in a custom location');
      return false;
    }
    
    console.log('2. Checking PostgreSQL service...');
    try {
      execSync('sc query postgresql-x64-15', { stdio: 'ignore' });
      console.log('✅ PostgreSQL service found: postgresql-x64-15');
    } catch (e) {
      try {
        execSync('sc query postgresql-15', { stdio: 'ignore' });
        console.log('✅ PostgreSQL service found: postgresql-15');
      } catch (e) {
        try {
          execSync('sc query PostgreSQL', { stdio: 'ignore' });
          console.log('✅ PostgreSQL service found: PostgreSQL');
        } catch (e) {
          console.log('❌ No running PostgreSQL service found');
          console.log('\n💡 Try starting PostgreSQL service manually:');
          console.log('   Run as Administrator: net start postgresql-x64-15');
          return false;
        }
      }
    }
    
    return true;
    
  } catch (error) {
    console.log('❌ Error checking PostgreSQL:', error.message);
    return false;
  }
}

function provideInstallationInstructions() {
  console.log('\n📥 PostgreSQL Installation Instructions:');
  console.log('========================================');
  console.log('1. Download PostgreSQL from: https://www.postgresql.org/download/windows/');
  console.log('2. Use the installer by EDB (EnterpriseDB)');
  console.log('3. During installation:');
  console.log('   - Set superuser password (remember this!)');
  console.log('   - Use default port 5432');
  console.log('   - Use default locale');
  console.log('4. Make sure to check "Stack Builder" to install additional tools');
  console.log('\n🔧 After installation:');
  console.log('   - Service should start automatically');
  console.log('   - Default username: postgres');
  console.log('   - Use the password you set during installation');
}

if (!checkPostgreSQL()) {
  provideInstallationInstructions();
} else {
  console.log('\n✅ PostgreSQL appears to be installed and running!');
  console.log('💡 Update your .env file with correct credentials');
}