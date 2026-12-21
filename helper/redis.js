import { createClient } from 'redis';
import { redis } from '../config.js';

const client = createClient({
  url: redis.url,
  socket: {
    connectTimeout: 10000, // 10 seconds
    reconnectStrategy: (retries) => {
      if (retries > 5) {
        return new Error('Max retries reached');
      }
      return Math.min(retries * 1000, 30000); // Exponential backoff
    },
  },
});

// Log errors but prevent the app from crashing
client.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

export default client;
