# Amrutam Telemedicine API Documentation

## Base URL
`http://localhost:3000/api`

## Authentication
All endpoints except `/auth/register` and `/auth/login` require JWT authentication.

## Core Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - User login

### Bookings
- `POST /booking` - Create new booking (Patient only)
- `GET /booking` - Get user's bookings
- `PUT /booking/:id/cancel` - Cancel booking

### Consultations
- `GET /consultations` - Get user's consultations
- `GET /consultations/:id` - Get consultation details
- `PUT /consultations/:id/status` - Update status (Doctor only)
- `POST /consultations/:id/prescription` - Add prescription (Doctor only)

### Search
- `GET /search/doctors` - Search doctors
- `GET /search/doctors/:id/availability` - Get doctor availability
- `GET /search/doctors/:id` - Get doctor details

### User Management
- `GET /user/profile` - Get user profile
- `PUT /user/profile` - Update profile
- `POST /user/change-password` - Change password

### Admin
- `GET /admin/stats` - System statistics
- `GET /admin/analytics/consultations` - Consultation analytics
- `GET /admin/doctor-verifications` - Doctor verification requests