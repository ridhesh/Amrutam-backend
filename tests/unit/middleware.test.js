const { validateUserRegistration, validateBooking } = require('../../src/shared/middleware');

describe('Middleware Validation', () => {
  let mockReq, mockRes, mockNext;

  beforeEach(() => {
    mockReq = {
      body: {}
    };
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn()
    };
    mockNext = jest.fn();
  });

  describe('validateUserRegistration', () => {
    it('should pass validation with correct data', () => {
      mockReq.body = {
        email: 'test@example.com',
        password: 'password123',
        role: 'patient',
        firstName: 'John',
        lastName: 'Doe'
      };

      validateUserRegistration(mockReq, mockRes, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should fail validation with missing fields', () => {
      mockReq.body = {
        email: 'test@example.com'
      };

      validateUserRegistration(mockReq, mockRes, mockNext);
      
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ 
        error: 'Missing required fields: password, role, firstName, lastName' 
      });
    });

    it('should fail validation with invalid role', () => {
      mockReq.body = {
        email: 'test@example.com',
        password: 'password123',
        role: 'invalid_role',
        firstName: 'John',
        lastName: 'Doe'
      };

      validateUserRegistration(mockReq, mockRes, mockNext);
      
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid role' });
    });

    it('should fail validation with short password', () => {
      mockReq.body = {
        email: 'test@example.com',
        password: 'short',
        role: 'patient',
        firstName: 'John',
        lastName: 'Doe'
      };

      validateUserRegistration(mockReq, mockRes, mockNext);
      
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Password must be at least 8 characters' });
    });

    it('should fail validation with invalid email', () => {
      mockReq.body = {
        email: 'invalid-email',
        password: 'password123',
        role: 'patient',
        firstName: 'John',
        lastName: 'Doe'
      };

      validateUserRegistration(mockReq, mockRes, mockNext);
      
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Invalid email format' });
    });
  });

  describe('validateBooking', () => {
    it('should pass validation with correct data', () => {
      mockReq.body = {
        slotId: 1,
        symptoms: 'Fever and cough'
      };

      validateBooking(mockReq, mockRes, mockNext);
      
      expect(mockNext).toHaveBeenCalled();
      expect(mockRes.status).not.toHaveBeenCalled();
    });

    it('should fail validation with missing slotId', () => {
      mockReq.body = {
        symptoms: 'Fever and cough'
      };

      validateBooking(mockReq, mockRes, mockNext);
      
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Slot ID and symptoms are required' });
    });

    it('should fail validation with missing symptoms', () => {
      mockReq.body = {
        slotId: 1
      };

      validateBooking(mockReq, mockRes, mockNext);
      
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Slot ID and symptoms are required' });
    });

    it('should fail validation with empty symptoms', () => {
      mockReq.body = {
        slotId: 1,
        symptoms: ''
      };

      validateBooking(mockReq, mockRes, mockNext);
      
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Symptoms cannot be empty' });
    });

    it('should fail validation with whitespace-only symptoms', () => {
      mockReq.body = {
        slotId: 1,
        symptoms: '   '
      };

      validateBooking(mockReq, mockRes, mockNext);
      
      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({ error: 'Symptoms cannot be empty' });
    });
  });
});