import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../../src/app';
import { prisma } from '../../src/config/database';
import bcrypt from 'bcryptjs';
import * as jwtUtils from '../../src/utils/jwt';

describe('Auth API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const userRole = { id: 'role-1', name: 'USER' };
      const newUser = {
        id: 'user-1',
        email: 'newuser@test.com',
        firstName: 'Test',
        lastName: 'User',
        passwordHash: 'hash',
        roles: [{ role: userRole }],
        status: 'ACTIVE',
        createdAt: new Date(),
      };

      (prisma.user.findUnique as any).mockResolvedValue(null);
      (prisma.role.findUnique as any).mockResolvedValue(userRole);
      (prisma.user.create as any).mockResolvedValue(newUser);
      (prisma.cart.create as any).mockResolvedValue({});
      (prisma.wishlist.create as any).mockResolvedValue({});
      (prisma.giftPointAccount.create as any).mockResolvedValue({});

      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'newuser@test.com', password: 'Password123', firstName: 'Test', lastName: 'User' });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.email).toBe('newuser@test.com');
    });

    it('should reject registration with invalid email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'not-an-email', password: 'Password123', firstName: 'Test', lastName: 'User' });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
    });

    it('should reject registration with short password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'valid@email.com', password: 'short', firstName: 'Test', lastName: 'User' });

      expect(res.status).toBe(422);
    });

    it('should reject duplicate email', async () => {
      (prisma.user.findUnique as any).mockResolvedValue({ id: 'existing' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'existing@test.com', password: 'Password123', firstName: 'Test', lastName: 'User' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_EXISTS');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login with correct credentials', async () => {
      const hash = await bcrypt.hash('Password123', 1);
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 'user-1',
        email: 'user@test.com',
        passwordHash: hash,
        firstName: 'Test',
        lastName: 'User',
        status: 'ACTIVE',
        roles: [{ role: { name: 'USER' } }],
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'user@test.com', password: 'Password123' });

      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeTruthy();
    });

    it('should reject wrong password', async () => {
      const hash = await bcrypt.hash('CorrectPass', 1);
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 'user-1',
        email: 'user@test.com',
        passwordHash: hash,
        status: 'ACTIVE',
        roles: [{ role: { name: 'USER' } }],
      });

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'user@test.com', password: 'WrongPass' });

      expect(res.status).toBe(401);
    });

    it('should reject unknown user', async () => {
      (prisma.user.findUnique as any).mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'unknown@test.com', password: 'Password123' });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return user profile with valid token', async () => {
      const token = jwtUtils.signToken({ id: 'user-1', email: 'u@t.com', firstName: 'T', lastName: 'U', roles: ['USER'] });
      (prisma.user.findUnique as any).mockResolvedValue({
        id: 'user-1', email: 'u@t.com', firstName: 'T', lastName: 'U',
        status: 'ACTIVE', roles: [{ role: { name: 'USER' } }], createdAt: new Date(),
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.email).toBe('u@t.com');
    });

    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });
  });
});

describe('Health Check', () => {
  it('should return healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('healthy');
  });
});
