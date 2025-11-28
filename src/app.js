const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const { swaggerUi, specs } = require('./shared/swagger');
const { authLimiter, apiLimiter } = require('./shared/rateLimiter');

const authRoutes = require('./auth/routes');
const bookingRoutes = require('./booking/routes');
const consultationRoutes = require('./consultation/routes');
const searchRoutes = require('./search/routes');
const adminRoutes = require('./admin/routes');
const userRoutes = require('./user/routes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(mongoSanitize());
app.use(hpp());
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', authLimiter);
app.use('/api', apiLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/api/consultations', consultationRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/metrics', (req, res) => {
  res.json({ uptime: process.uptime(), memory: process.memoryUsage() });
});

app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((error, req, res, next) => {
  console.error('Error:', error);
  res.status(500).json({ error: 'Internal server error' });
});

module.exports = app;