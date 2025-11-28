const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Amrutam Telemedicine API',
      version: '1.0.0',
      description: 'Production-grade telemedicine backend system',
      contact: {
        name: 'API Support',
        email: 'support@amrutam.com'
      }
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: {
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            email: { type: 'string' },
            role: { type: 'string', enum: ['patient', 'doctor', 'admin'] },
            isVerified: { type: 'boolean' },
            firstName: { type: 'string' },
            lastName: { type: 'string' }
          }
        },
        AuthResponse: {
          type: 'object',
          properties: {
            token: { type: 'string' },
            user: { $ref: '#/components/schemas/User' }
          }
        },
        Consultation: {
          type: 'object',
          properties: {
            id: { type: 'integer' },
            patientId: { type: 'integer' },
            doctorId: { type: 'integer' },
            slotId: { type: 'integer' },
            symptoms: { type: 'string' },
            status: { type: 'string' },
            consultationDate: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  },
  apis: ['./src/**/routes.js']
};

const specs = swaggerJsdoc(options);

module.exports = { swaggerUi, specs };