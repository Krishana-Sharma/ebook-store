import { prisma } from '../config/database';

export class CartService {
  async getCart(userId: string) {
    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            book: {
              include: {
                author: { select: { name: true } },
                prices: { where: { active: true } },
                categories: { include: { category: { select: { name: true } } } },
              },
            },
          },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              book: {
                include: {
                  author: { select: { name: true } },
                  prices: { where: { active: true } },
                  categories: { include: { category: { select: { name: true } } } },
                },
              },
            },
          },
        },
      });
    }

    return this.formatCart(cart);
  }

  async addItem(userId: string, bookId: string, format = 'EPUB') {
    // Check if user already owns this book
    const alreadyOwned = await prisma.ebookAccess.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });
    if (alreadyOwned) {
      throw { code: 'ALREADY_OWNED', message: 'You already own this ebook', status: 409 };
    }

    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: { prices: { where: { active: true } } },
    });
    if (!book) throw { code: 'BOOK_NOT_FOUND', message: 'Book not found', status: 404 };

    const priceRecord = book.prices.find((p) => p.format === format) ?? book.prices[0];
    if (!priceRecord) throw { code: 'PRICE_NOT_FOUND', message: 'Price not configured', status: 400 };

    const unitPrice = priceRecord.discountPrice ?? priceRecord.price;

    let cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) cart = await prisma.cart.create({ data: { userId } });

    // Check if already in cart
    const existing = await prisma.cartItem.findUnique({
      where: { cartId_bookId: { cartId: cart.id, bookId } },
    });
    if (existing) {
      throw { code: 'ALREADY_IN_CART', message: 'Book already in cart', status: 409 };
    }

    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        bookId,
        format: format as 'EPUB' | 'PDF' | 'MOBI' | 'AZW',
        quantity: 1,
        unitPrice,
      },
    });

    return this.getCart(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) throw { code: 'CART_NOT_FOUND', message: 'Cart not found', status: 404 };

    const item = await prisma.cartItem.findUnique({ where: { id: itemId } });
    if (!item || item.cartId !== cart.id) {
      throw { code: 'ITEM_NOT_FOUND', message: 'Cart item not found', status: 404 };
    }

    await prisma.cartItem.delete({ where: { id: itemId } });
    return this.getCart(userId);
  }

  async clearCart(userId: string) {
    const cart = await prisma.cart.findUnique({ where: { userId } });
    if (!cart) return;
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private formatCart(cart: any) {
    const items = cart.items.map((item: any) => {
      const price = item.book.prices.find((p: any) => p.format === item.format && p.active)
        ?? item.book.prices[0];
      return {
        id: item.id,
        bookId: item.bookId,
        format: item.format,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        book: {
          id: item.book.id,
          title: item.book.title,
          slug: item.book.slug,
          coverImageUrl: item.book.coverImageUrl,
          author: item.book.author,
          categories: item.book.categories?.map((c: any) => c.category),
          originalPrice: price?.price,
          discountPrice: price?.discountPrice,
        },
      };
    });

    const subtotal = items.reduce(
      (sum: number, item: any) => sum + item.unitPrice * item.quantity,
      0
    );

    return {
      id: cart.id,
      status: cart.status,
      items,
      subtotal,
      itemCount: items.length,
    };
  }
}
