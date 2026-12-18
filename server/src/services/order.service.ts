import { prisma } from '../config/database';
import { config } from '../config';
import { CartService } from './cart.service';
import { generateOrderNumber } from '../utils/jwt';
import { PaymentMethod } from '@prisma/client';

const cartService = new CartService();

export interface CheckoutInput {
  addressId?: string;
  paymentMethod: PaymentMethod;
  giftPointsToRedeem?: number;
  couponCode?: string;
}

export class OrderService {
  async createOrder(userId: string, input: CheckoutInput) {
    const cart = await cartService.getCart(userId);
    if (!cart.items.length) {
      throw { code: 'EMPTY_CART', message: 'Cart is empty', status: 400 };
    }

    let discount = 0;
    let giftPointsDiscount = 0;
    let giftPointsRedeemed = 0;
    let couponDiscount = 0;

    // Process gift points redemption
    if (input.giftPointsToRedeem && input.giftPointsToRedeem > 0) {
      const account = await prisma.giftPointAccount.findUnique({ where: { userId } });
      if (!account) throw { code: 'NO_WALLET', message: 'Wallet not found', status: 404 };

      const maxByPercent = cart.subtotal * (config.giftPoints.maxRedemptionPercent / 100);
      const pointsToUse = Math.min(
        input.giftPointsToRedeem,
        account.balance,
        Math.floor(maxByPercent / config.giftPoints.toInrRate)
      );
      giftPointsRedeemed = pointsToUse;
      giftPointsDiscount = pointsToUse * config.giftPoints.toInrRate;
      discount += giftPointsDiscount;
    }

    // Process coupon
    if (input.couponCode) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: input.couponCode.toUpperCase() },
      });
      if (coupon && coupon.active && new Date() >= coupon.validFrom && new Date() <= coupon.validTo) {
        const base = cart.subtotal - discount;
        if (base >= coupon.minOrderValue) {
          if (coupon.discountType === 'PERCENTAGE') {
            couponDiscount = (base * coupon.discountValue) / 100;
            if (coupon.maxDiscount) couponDiscount = Math.min(couponDiscount, coupon.maxDiscount);
          } else {
            couponDiscount = coupon.discountValue;
          }
          discount += couponDiscount;
        }
      }
    }

    const tax = 0; // Digital goods, no GST for simplification
    const total = Math.max(0, cart.subtotal - discount + tax);

    const order = await prisma.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        addressId: input.addressId,
        subtotal: cart.subtotal,
        discount,
        giftPointsRedeemed,
        giftPointsDiscount,
        couponDiscount,
        tax,
        total,
        paymentStatus: 'INITIATED',
        items: {
          create: cart.items.map((item: any) => ({
            bookId: item.bookId,
            format: item.format,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            discount: 0,
            total: item.unitPrice * item.quantity,
          })),
        },
      },
      include: {
        items: { include: { book: { select: { title: true, coverImageUrl: true } } } },
        address: true,
      },
    });

    return order;
  }

  async confirmOrder(orderId: string, userId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) throw { code: 'ORDER_NOT_FOUND', message: 'Order not found', status: 404 };
    if (order.userId !== userId) throw { code: 'FORBIDDEN', message: 'Forbidden', status: 403 };

    // Grant ebook access for each item
    await Promise.all(
      order.items.map((item) =>
        prisma.ebookAccess.upsert({
          where: { userId_bookId: { userId, bookId: item.bookId } },
          create: { userId, bookId: item.bookId, orderId, accessStatus: 'GRANTED' },
          update: { accessStatus: 'GRANTED' },
        })
      )
    );

    // Deduct gift points
    if (order.giftPointsRedeemed > 0) {
      const account = await prisma.giftPointAccount.findUnique({ where: { userId } });
      if (account) {
        await prisma.giftPointAccount.update({
          where: { userId },
          data: { balance: { decrement: order.giftPointsRedeemed } },
        });
        await prisma.giftPointTransaction.create({
          data: {
            accountId: account.id,
            type: 'REDEEMED',
            points: -order.giftPointsRedeemed,
            reference: order.orderNumber,
            notes: `Redeemed for order ${order.orderNumber}`,
          },
        });
      }
    }

    // Award gift points (1 point per ₹1 spent)
    const pointsEarned = Math.floor(order.total * config.giftPoints.perInr);
    if (pointsEarned > 0) {
      const account = await prisma.giftPointAccount.findUnique({ where: { userId } });
      if (account) {
        await prisma.giftPointAccount.update({
          where: { userId },
          data: { balance: { increment: pointsEarned } },
        });
        await prisma.giftPointTransaction.create({
          data: {
            accountId: account.id,
            type: 'EARNED',
            points: pointsEarned,
            reference: order.orderNumber,
            notes: `Points earned for order ${order.orderNumber}`,
          },
        });
      }
    }

    // Mark order confirmed and clear cart
    const confirmed = await prisma.order.update({
      where: { id: orderId },
      data: { status: 'CONFIRMED', paymentStatus: 'SUCCESS' },
      include: {
        items: { include: { book: { select: { title: true, coverImageUrl: true, author: { select: { name: true } } } } } },
        address: true,
        payments: true,
      },
    });

    await cartService.clearCart(userId);

    return confirmed;
  }

  async getOrders(userId: string, page: number, limit: number) {
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { userId },
        include: {
          items: {
            include: {
              book: {
                select: { title: true, coverImageUrl: true, author: { select: { name: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where: { userId } }),
    ]);

    return { orders, total };
  }

  async getOrderById(orderId: string, userId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            book: {
              include: {
                author: { select: { name: true } },
                publisher: { select: { name: true } },
              },
            },
          },
        },
        address: true,
        payments: true,
      },
    });

    if (!order) throw { code: 'ORDER_NOT_FOUND', message: 'Order not found', status: 404 };
    if (order.userId !== userId) throw { code: 'FORBIDDEN', message: 'Forbidden', status: 403 };

    return order;
  }

  async cancelOrder(orderId: string, userId: string) {
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw { code: 'ORDER_NOT_FOUND', message: 'Order not found', status: 404 };
    if (order.userId !== userId) throw { code: 'FORBIDDEN', message: 'Forbidden', status: 403 };
    if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
      throw { code: 'CANNOT_CANCEL', message: 'Order cannot be cancelled', status: 400 };
    }

    return prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED', paymentStatus: 'CANCELLED' },
    });
  }
}
