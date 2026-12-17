import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase, getDatabaseStatus } from './config/db.js';
import { env } from './config/env.js';
import { seedDatabaseIfEmpty } from './seed/seedData.js';

const app = createApp();
let server = null;

async function start() {
  try {
    await connectDatabase();
    const dbStatus = getDatabaseStatus();
    console.log(`Database connected (${dbStatus.mode}: ${dbStatus.state})`);

    if (dbStatus.mode === 'in-memory') {
      const seeded = await seedDatabaseIfEmpty();
      if (seeded.seeded) {
        console.log(
          `Seeded in-memory database with ${seeded.runbooks} runbooks and ${seeded.incidents} incidents`
        );
      }
    }

    server = app.listen(env.port, () => {
      console.log(`API server listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start();
