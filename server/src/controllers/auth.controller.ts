import { Request, Response } from 'express';
import { AuthService } from '../services/auth.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';
import { z } from 'zod';

const authService = new AuthService();

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function register(req: Request, res: Response): Promise<void> {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'VALIDATION_ERROR', 'Invalid input', 422, parsed.error.errors);
    return;
  }

  try {
    const result = await authService.register(parsed.data);
    sendSuccess(res, result, 201, 'Registration successful');
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'VALIDATION_ERROR', 'Invalid input', 422, parsed.error.errors);
    return;
  }

  try {
    const result = await authService.login(parsed.data);
    sendSuccess(res, result, 200, 'Login successful');
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 401);
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  sendSuccess(res, null, 200, 'Logged out successfully');
}

export async function getMe(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const profile = await authService.getProfile(userId);
    sendSuccess(res, profile);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}
