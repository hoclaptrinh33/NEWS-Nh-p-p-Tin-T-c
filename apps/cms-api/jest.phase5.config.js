const baseConfig = require('./jest.config');

module.exports = {
  ...baseConfig,
  collectCoverageFrom: [
    'src/ai-pipeline/ai-pipeline.service.ts',
    'src/health/health.controller.ts',
  ],
  coverageDirectory: '../../coverage/phase5-critical',
  coverageThreshold: {
    global: {
      statements: 85,
      branches: 80,
      functions: 85,
      lines: 85,
    },
  },
};
