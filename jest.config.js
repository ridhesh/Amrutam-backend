module.exports = {
    testEnvironment: 'node',
    testMatch: [
      '**/tests/**/*.test.js'
    ],
    collectCoverageFrom: [
      'src/**/*.js',
      '!src/config/**',
      '!src/app.js',
      '!src/server.js'
    ],
    coverageThreshold: {
      global: {
        branches: 70,
        functions: 70,
        lines: 70,
        statements: 70
      }
    },
    setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
    testTimeout: 10000
  };