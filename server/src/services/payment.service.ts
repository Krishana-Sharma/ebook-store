import { prisma } from '../config/database';
import { config } from '../config';
import { v4 as uuidv4 } from 'uuid';
import { PaymentMethod, PaymentStatus } from '@prisma/client';

// ─── Payment Gateway Interface ───────────────────────────────────────────────

export interface PaymentGatewayRequest {
  orderId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  metadata?: Record<string, unknown>;
}

export interface PaymentGatewayResponse {
  transactionId: string;
  status: PaymentStatus;
  gatewayRef?: string;
  message?: string;
}

export interface IPaymentGateway {
  processPayment(request: PaymentGatewayRequest): Promise<PaymentGatewayResponse>;
  refundPayment(transactionId: string, amount: number): Promise<PaymentGatewayResponse>;
}

// ─── Mock Payment Gateway ─────────────────────────────────────────────────────

export class MockPaymentGateway implements IPaymentGateway {
  async processPayment(request: PaymentGatewayRequest): Promise<PaymentGatewayResponse> {
    // Simulate processing delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    const transactionId = `MOCK-TXN-${uuidv4()}`;
    const isSuccess = Math.random() < config.mockPayment.successRate;

    return {
      transactionId,
      status: isSuccess ? 'SUCCESS' : 'FAILED',
      gatewayRef: `GW-${Date.now()}`,
      message: isSuccess ? 'Payment processed successfully' : 'Payment declined by bank',
    };
  }

  async refundPayment(transactionId: string, amount: number): Promise<PaymentGatewayResponse> {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return {
      transactionId: `REFUND-${transactionId}`,
      status: 'REFUNDED',
      gatewayRef: `REFUND-GW-${Date.now()}`,
      message: `Refund of ${amount} processed`,
    };
  }
}

// ─── Payment Service ──────────────────────────────────────────────────────────

export class PaymentService {
  private gateway: IPaymentGateway;

  constructor(gateway?: IPaymentGateway) {
    this.gateway = gateway ?? new MockPaymentGateway();
  }

  async initiatePayment(orderId: string, userId: string, method: PaymentMethod) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw { code: 'ORDER_NOT_FOUND', message: 'Order not found', status: 404 };
    if (order.userId !== userId) throw { code: 'FORBIDDEN', message: 'Forbidden', status: 403 };

    const payment = await prisma.payment.create({
      data: {
        orderId,
        paymentMethod: method,
        amount: order.total,
        currency: 'INR',
        status: 'INITIATED',
      },
    });

    await prisma.order.update({
      where: { id: orderId },
      data: { paymentStatus: 'INITIATED' },
    });

    return payment;
  }

  async confirmPayment(paymentId: string, userId: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });

    if (!payment) throw { code: 'PAYMENT_NOT_FOUND', message: 'Payment not found', status: 404 };
    if (payment.order.userId !== userId) throw { code: 'FORBIDDEN', message: 'Forbidden', status: 403 };

    await prisma.payment.update({
      where: { id: paymentId },
      data: { status: 'PROCESSING' },
    });

    const result = await this.gateway.processPayment({
      orderId: payment.orderId,
      amount: payment.amount,
      currency: payment.currency,
      method: payment.paymentMethod,
    });

    const updatedPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: result.status,
        transactionId: result.transactionId,
        gatewayRef: result.gatewayRef,
      },
    });

    await prisma.order.update({
      where: { id: payment.orderId },
      data: { paymentStatus: result.status },
    });

    return { payment: updatedPayment, success: result.status === 'SUCCESS', message: result.message };
  }

  async getPayment(paymentId: string, userId: string) {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: { select: { userId: true, orderNumber: true } } },
    });

    if (!payment) throw { code: 'PAYMENT_NOT_FOUND', message: 'Payment not found', status: 404 };
    if (payment.order.userId !== userId) throw { code: 'FORBIDDEN', message: 'Forbidden', status: 403 };

    return payment;
  }
}
