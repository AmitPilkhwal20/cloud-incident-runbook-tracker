import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { env } from './env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_MEMORY_CACHE_DIR = path.resolve(
  __dirname,
  '../../node_modules/.cache/mongodb-memory-server'
);

let memoryServer = null;
let connectionMode = 'mongodb';

const READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

/**
 * Connect Mongoose to either a configured MongoDB URI or an explicit in-memory instance.
 */
export async function connectDatabase(customUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  let uri = customUri || env.mongoUri;

  if (!customUri && env.useInMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      binary: { downloadDir: DEFAULT_MEMORY_CACHE_DIR },
    });
    uri = memoryServer.getUri();
    connectionMode = 'in-memory';
  } else {
    connectionMode = 'mongodb';
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  return mongoose.connection;
}

/**
 * Cleanly close the Mongoose connection and stop any in-memory server.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

/**
 * Report current database connectivity metadata for health checks.
 */
export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    readyState,
    state: READY_STATES[readyState] || 'unknown',
    mode: connectionMode,
  };
}
