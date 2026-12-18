import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateOrderNumber, generateSlug, verifyToken, signToken } from '../../src/utils/jwt';
import { parsePagination } from '../../src/utils/response';

describe('generateOrderNumber', () => {
  it('should start with BW-', () => {
    const orderNo = generateOrderNumber();
    expect(orderNo).toMatch(/^BW-/);
  });

  it('should generate unique order numbers', () => {
    const nums = new Set(Array.from({ length: 100 }, generateOrderNumber));
    expect(nums.size).toBe(100);
  });
});

describe('generateSlug', () => {
  it('should convert to lowercase with hyphens', () => {
    expect(generateSlug('Hello World')).toBe('hello-world');
  });

  it('should remove special characters', () => {
    expect(generateSlug("Dragon's Throne!")).toBe('dragons-throne');
  });

  it('should collapse multiple hyphens', () => {
    expect(generateSlug('Hello  World')).toBe('hello-world');
  });
});

describe('JWT utils', () => {
  const mockUser = { id: '1', email: 'test@test.com', firstName: 'Test', lastName: 'User', roles: ['USER'] };

  it('should sign and verify a token', () => {
    const token = signToken(mockUser);
    const decoded = verifyToken(token);
    expect(decoded.id).toBe(mockUser.id);
    expect(decoded.email).toBe(mockUser.email);
    expect(decoded.roles).toEqual(['USER']);
  });

  it('should throw on invalid token', () => {
    expect(() => verifyToken('invalid.token.here')).toThrow();
  });
});

describe('parsePagination', () => {
  it('should parse valid page and limit', () => {
    const result = parsePagination({ page: '2', limit: '10' });
    expect(result.page).toBe(2);
    expect(result.limit).toBe(10);
    expect(result.skip).toBe(10);
  });

  it('should default to page 1, limit 20', () => {
    const result = parsePagination({});
    expect(result.page).toBe(1);
    expect(result.limit).toBe(20);
    expect(result.skip).toBe(0);
  });

  it('should cap limit at 100', () => {
    const result = parsePagination({ limit: '500' });
    expect(result.limit).toBe(100);
  });

  it('should enforce minimum page of 1', () => {
    const result = parsePagination({ page: '-5' });
    expect(result.page).toBe(1);
  });
});
