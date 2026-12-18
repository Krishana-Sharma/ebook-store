import { Request, Response } from 'express';
import { CartService } from '../services/cart.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthRequest } from '../types';

function p(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

const cartService = new CartService();

export async function getCart(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const cart = await cartService.getCart(userId);
    sendSuccess(res, cart);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 500);
  }
}

export async function addToCart(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const { bookId, format } = req.body as { bookId?: string; format?: string };

  if (!bookId) {
    sendError(res, 'VALIDATION_ERROR', 'bookId is required', 422);
    return;
  }

  try {
    const cart = await cartService.addItem(userId, bookId, format);
    sendSuccess(res, cart, 201);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function removeFromCart(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const cart = await cartService.removeItem(userId, p(req.params['id']));
    sendSuccess(res, cart);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function clearCart(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    await cartService.clearCart(userId);
    sendSuccess(res, null, 204);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 500);
  }
}
