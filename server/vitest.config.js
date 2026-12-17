import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: 'node',
    hookTimeout: 60000,
    testTimeout: 30000,
    env: {
      MONGOMS_DOWNLOAD_DIR: path.join(__dirname, 'node_modules', '.cache', 'mongodb-memory-server'),
    },
  },
});
