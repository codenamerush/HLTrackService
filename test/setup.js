// Jest setup file
import { jest } from '@jest/globals';

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.BASE_SHORT_URL = 'http://localhost:3000';
process.env.RATE_LIMIT_PER_MINUTE = '2';
