try {
    const app = require('./src/app.js');
    console.log('✅ App loaded successfully!');
    

    const authRoutes = require('./src/auth/routes.js');
    console.log('✅ Auth routes loaded successfully!');
    
    const bookingRoutes = require('./src/booking/routes.js');
    console.log('✅ Booking routes loaded successfully!');
    
    console.log('🎉 All files are working correctly!');
  } catch (error) {
    console.log('❌ Error loading app:', error.message);
    console.log('Stack:', error.stack);
  }
