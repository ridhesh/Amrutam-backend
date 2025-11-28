const jwt = require('jsonwebtoken');
const { query } = require('./database');

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token required' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await query(
      `SELECT u.id, u.email, u.role, u.is_verified, p.first_name, p.last_name 
       FROM users u 
       LEFT JOIN profiles p ON u.id = p.user_id 
       WHERE u.id = $1`,
      [decoded.userId]
    );
    if (result.rows.length === 0) return res.status(401).json({ error: 'User not found' });
    req.user = result.rows[0];
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Insufficient permissions' });
    next();
  };
};

const validateUserRegistration = (req, res, next) => {
  const { email, password, role, firstName, lastName } = req.body;
  
  const missingFields = [];
  if (!email) missingFields.push('email');
  if (!password) missingFields.push('password');
  if (!role) missingFields.push('role');
  if (!firstName) missingFields.push('firstName');
  if (!lastName) missingFields.push('lastName');
  
  if (missingFields.length > 0) {
    return res.status(400).json({ 
      error: `Missing required fields: ${missingFields.join(', ')}` 
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  if (!['patient', 'doctor'].includes(role)) {
    return res.status(400).json({ error: 'Invalid role' });
  }
  
  if (password.length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  
  next();
};

const validateBooking = (req, res, next) => {
  const { slotId, symptoms } = req.body;
  
  // First check if fields exist (not undefined/null)
  if (slotId === undefined || symptoms === undefined) {
    return res.status(400).json({ error: 'Slot ID and symptoms are required' });
  }
  
  // Then check if symptoms is not empty after trimming
  if (symptoms.trim().length === 0) {
    return res.status(400).json({ error: 'Symptoms cannot be empty' });
  }
  
  next();
};

module.exports = { authenticateToken, authorize, validateUserRegistration, validateBooking };