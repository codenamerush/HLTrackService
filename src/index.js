import 'dotenv/config';
import mongoose from 'mongoose';
import Redis from 'ioredis';
import { createApp } from './app.js';
import pino from 'pino';

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/tracking_links';
const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

// Initialize logger
const logger = pino({
  transport: { target: 'pino-pretty', options: { colorize: true } },
  level: 'info',
});

async function bootstrap() {
  try {
    // Connect MongoDB
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    logger.info('Connected to MongoDB');

    // Connect Redis
    const redis = new Redis(REDIS_URL);
    redis.on('error', (err) => logger.error('Redis error', err));

    const app = createApp(redis, logger);

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch (err) {
    logger.error('Failed to start server', err);
    process.exit(1);
  }
}

bootstrap();