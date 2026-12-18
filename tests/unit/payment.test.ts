import { describe, it, expect, vi, beforeEach } from 'vitest';
import { PaymentService, MockPaymentGateway } from '../../src/services/payment.service';
import { prisma } from '../../src/config/database';

describe('MockPaymentGateway', () => {
  it('should process a payment and return a transaction id', async () => {
    const gateway = new MockPaymentGateway();
    const result = await gateway.processPayment({
      orderId: 'order-1',
      amount: 500,
      currency: 'INR',
      method: 'UPI',
    });

    expect(result.transactionId).toMatch(/^MOCK-TXN-/);
    expect(['SUCCESS', 'FAILED']).toContain(result.status);
    expect(result.gatewayRef).toBeTruthy();
  });

  it('should process a refund', async () => {
    const gateway = new MockPaymentGateway();
    const result = await gateway.refundPayment('TXN-123', 500);

    expect(result.status).toBe('REFUNDED');
    expect(result.transactionId).toMatch(/^REFUND-/);
  });
});

describe('PaymentService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should initiate payment for a valid order', async () => {
    const mockOrder = { id: 'order-1', userId: 'user-1', total: 500 };
    const mockPayment = { id: 'payment-1', orderId: 'order-1', status: 'INITIATED', amount: 500, paymentMethod: 'UPI', currency: 'INR', createdAt: new Date(), updatedAt: new Date() };

    (prisma.order.findUnique as any).mockResolvedValue(mockOrder);
    (prisma.payment.create as any).mockResolvedValue(mockPayment);
    (prisma.order.update as any).mockResolvedValue({ ...mockOrder, paymentStatus: 'INITIATED' });

    const service = new PaymentService();
    const payment = await service.initiatePayment('order-1', 'user-1', 'UPI');

    expect(payment.orderId).toBe('order-1');
    expect(prisma.payment.create).toHaveBeenCalled();
  });

  it('should throw FORBIDDEN when user does not own the order', async () => {
    (prisma.order.findUnique as any).mockResolvedValue({ id: 'order-1', userId: 'other-user', total: 500 });

    const service = new PaymentService();
    await expect(service.initiatePayment('order-1', 'user-1', 'UPI')).rejects.toMatchObject({
      code: 'FORBIDDEN',
      status: 403,
    });
  });

  it('should throw ORDER_NOT_FOUND when order does not exist', async () => {
    (prisma.order.findUnique as any).mockResolvedValue(null);

    const service = new PaymentService();
    await expect(service.initiatePayment('nonexistent', 'user-1', 'UPI')).rejects.toMatchObject({
      code: 'ORDER_NOT_FOUND',
      status: 404,
    });
  });
});
