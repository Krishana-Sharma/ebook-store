import { PrismaClient } from '@prisma/client';
import { config } from '../config';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__prisma ??
  new PrismaClient({
    log: config.isDev ? ['error', 'warn'] : ['error'],
  });

if (config.isDev) {
  globalThis.__prisma = prisma;
}
