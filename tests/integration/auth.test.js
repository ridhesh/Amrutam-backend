const request = require('supertest');
const app = require('../../src/app');
const { pool } = require('../../src/shared/database');

const testPatient = {
  email: 'patient.test@example.com',
  password: 'password123',
  role: 'patient',
  firstName: 'Test',
  lastName: 'Patient'
};

describe('Authentication API', () => {
  beforeAll(async () => {
    // Ensure database connection
    await pool.query('SELECT 1');
  });

  beforeEach(async () => {
    // Clean up before each test
    await pool.query('DELETE FROM profiles WHERE user_id IN (SELECT id FROM users WHERE email LIKE $1)', ['%.test@example.com']);
    await pool.query('DELETE FROM users WHERE email LIKE $1', ['%.test@example.com']);
  });

  afterAll(async () => {
    await pool.end();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new patient successfully', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send(testPatient)
        .expect(201);

      expect(response.body.message).toBe('User registered successfully');
      expect(response.body.user).toHaveProperty('id');
      expect(response.body.user.email).toBe(testPatient.email);
    });

    it('should fail registration with duplicate email', async () => {
      // First registration
      await request(app)
        .post('/api/auth/register')
        .send(testPatient)
        .expect(201);

      // Second registration with same email
      const response = await request(app)
        .post('/api/auth/register')
        .send(testPatient)
        .expect(400);

      expect(response.body.error).toContain('already exists');
    });

    it('should fail registration with missing fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com'
        })
        .expect(400);

      expect(response.body.error).toContain('required');
    });

    it('should fail registration with invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...testPatient,
          email: 'invalid-email'
        })
        .expect(400);

      expect(response.body.error).toContain('Invalid email format');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create user for login tests
      await request(app)
        .post('/api/auth/register')
        .send(testPatient);
    });

    it('should login successfully', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testPatient.email,
          password: testPatient.password
        })
        .expect(200);

      expect(response.body.token).toBeDefined();
      expect(response.body.user.email).toBe(testPatient.email);
      expect(response.body.user.password).toBeUndefined();
    });

    it('should fail login with wrong password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testPatient.email,
          password: 'wrongpassword'
        })
        .expect(401);

      expect(response.body.error).toContain('Invalid credentials');
    });

    it('should fail login with non-existent user', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123'
        })
        .expect(401);

      expect(response.body.error).toContain('Invalid credentials');
    });
  });
});