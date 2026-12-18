import { Request, Response } from 'express';
import { OrderService } from '../services/order.service';
import { PaymentService } from '../services/payment.service';
import { sendSuccess, sendError, sendPaginated, parsePagination } from '../utils/response';
import { AuthRequest } from '../types';
import { z } from 'zod';

function p(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

const orderService = new OrderService();
const paymentService = new PaymentService();

const checkoutSchema = z.object({
  addressId: z.string().optional(),
  paymentMethod: z.enum(['CREDIT_CARD', 'DEBIT_CARD', 'UPI', 'NET_BANKING', 'WALLET', 'GIFT_POINTS', 'MIXED']),
  giftPointsToRedeem: z.number().min(0).optional(),
  couponCode: z.string().optional(),
});

export async function createOrder(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const parsed = checkoutSchema.safeParse(req.body);
  if (!parsed.success) {
    sendError(res, 'VALIDATION_ERROR', 'Invalid input', 422, parsed.error.errors);
    return;
  }

  try {
    const order = await orderService.createOrder(userId, parsed.data);
    sendSuccess(res, order, 201);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function confirmOrder(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const order = await orderService.confirmOrder(p(req.params['id']), userId);
    sendSuccess(res, order);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function getOrders(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const { orders, total } = await orderService.getOrders(userId, page, limit);
    sendPaginated(res, orders, total, page, limit);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 500);
  }
}

export async function getOrder(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const order = await orderService.getOrderById(p(req.params['id']), userId);
    sendSuccess(res, order);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 404);
  }
}

export async function cancelOrder(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const order = await orderService.cancelOrder(p(req.params['id']), userId);
    sendSuccess(res, order);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function initiatePayment(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const { orderId, paymentMethod } = req.body;

  if (!orderId || !paymentMethod) {
    sendError(res, 'VALIDATION_ERROR', 'orderId and paymentMethod are required', 422);
    return;
  }

  try {
    const payment = await paymentService.initiatePayment(orderId, userId, paymentMethod);
    sendSuccess(res, payment, 201);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function confirmPayment(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const result = await paymentService.confirmPayment(p(req.params['id']), userId);
    if (result.success) {
      await orderService.confirmOrder(result.payment.orderId, userId);
    }
    sendSuccess(res, result);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function getPayment(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const payment = await paymentService.getPayment(p(req.params['id']), userId);
    sendSuccess(res, payment);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 404);
  }
}
