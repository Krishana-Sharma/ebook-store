// Test setup
import { vi } from 'vitest';

// Mock Prisma
vi.mock('../config/database', () => ({
  prisma: {
    user: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    book: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn(), aggregate: vi.fn(() => ({ _avg: { rating: 4 }, _count: { id: 1 } })) },
    cart: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    cartItem: { findUnique: vi.fn(), create: vi.fn(), deleteMany: vi.fn(), delete: vi.fn() },
    role: { findUnique: vi.fn() },
    wishlist: { findUnique: vi.fn(), create: vi.fn() },
    wishlistItem: { upsert: vi.fn(), deleteMany: vi.fn() },
    giftPointAccount: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    giftPointTransaction: { create: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    order: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), count: vi.fn(), update: vi.fn() },
    orderItem: { findMany: vi.fn() },
    payment: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), findMany: vi.fn() },
    ebookAccess: { findUnique: vi.fn(), upsert: vi.fn(), findMany: vi.fn() },
    downloadHistory: { create: vi.fn() },
    address: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), update: vi.fn(), updateMany: vi.fn(), delete: vi.fn() },
    review: { findMany: vi.fn(), count: vi.fn(), upsert: vi.fn(), aggregate: vi.fn(() => ({ _avg: { rating: 4 }, _count: { id: 1 } })) },
    category: { findMany: vi.fn() },
    author: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    publisher: { findUnique: vi.fn(), findMany: vi.fn(), count: vi.fn() },
    coupon: { findUnique: vi.fn() },
    $connect: vi.fn(),
    $disconnect: vi.fn(),
  },
}));
