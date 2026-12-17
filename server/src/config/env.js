import 'dotenv/config';

const hasInMemoryFlag = process.argv.includes('--in-memory');

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/incident_tracker',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  useInMemoryDb: hasInMemoryFlag || process.env.USE_IN_MEMORY_DB === 'true',
};
