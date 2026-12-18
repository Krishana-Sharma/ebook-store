import app from './app';
import { config } from './config';
import { prisma } from './config/database';

async function main() {
  try {
    await prisma.$connect();
    console.log('✅ Database connected');

    app.listen(config.port, '127.0.0.1', () => {
      console.log(`🚀 BookVerse API running at http://127.0.0.1:${config.port}`);
      console.log(`📖 API Docs: http://127.0.0.1:${config.port}/api/docs`);
      console.log(`🌍 Environment: ${config.nodeEnv}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

main();
