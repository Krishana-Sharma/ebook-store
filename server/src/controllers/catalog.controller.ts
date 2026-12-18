import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { sendSuccess, sendError, sendPaginated, parsePagination } from '../utils/response';
import { AuthRequest, BookSortOptions } from '../types';
import { BookService, withPrice } from '../services/book.service';

const bookService = new BookService();

/** Normalize express route param to a plain string */
function p(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

// ─── Categories ──────────────────────────────────────────────────────────────

export async function getCategories(_req: Request, res: Response): Promise<void> {
  try {
    const categories = await prisma.category.findMany({
      where: { status: 'ACTIVE' },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    sendSuccess(res, categories);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function getCategoryBooks(req: Request, res: Response): Promise<void> {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const sortBy = (Array.isArray(req.query.sortBy) ? req.query.sortBy[0] : req.query.sortBy) as string | undefined;
    const { books, total } = await bookService.findAll(
      { categoryId: p(req.params["id"]), sortBy: (sortBy || 'rating') as BookSortOptions['sortBy'] },
      page,
      limit,
    );
    sendPaginated(res, books, total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

// ─── Authors ─────────────────────────────────────────────────────────────────

export async function getAuthors(req: Request, res: Response): Promise<void> {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const [authors, total] = await Promise.all([
      prisma.author.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      prisma.author.count(),
    ]);
    sendPaginated(res, authors, total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function getAuthor(req: Request, res: Response): Promise<void> {
  try {
    const author = await prisma.author.findUnique({ where: { id: p(req.params["id"]) } });
    if (!author) { sendError(res, 'AUTHOR_NOT_FOUND', 'Author not found', 404); return; }
    sendSuccess(res, author);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function getAuthorBooks(req: Request, res: Response): Promise<void> {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where: { status: 'ACTIVE', authorId: p(req.params["id"]) },
        include: {
          author: { select: { name: true } },
          publisher: { select: { name: true } },
          prices: { where: { active: true } },
          categories: { include: { category: { select: { name: true, slug: true } } } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { publicationDate: 'desc' },
      }),
      prisma.book.count({ where: { status: 'ACTIVE', authorId: p(req.params["id"]) } }),
    ]);
    sendPaginated(res, books.map(withPrice), total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

// ─── Publishers ───────────────────────────────────────────────────────────────

export async function getPublishers(req: Request, res: Response): Promise<void> {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const [publishers, total] = await Promise.all([
      prisma.publisher.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      prisma.publisher.count(),
    ]);
    sendPaginated(res, publishers, total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function getPublisher(req: Request, res: Response): Promise<void> {
  try {
    const publisher = await prisma.publisher.findUnique({ where: { id: p(req.params["id"]) } });
    if (!publisher) { sendError(res, 'PUBLISHER_NOT_FOUND', 'Publisher not found', 404); return; }
    sendSuccess(res, publisher);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function getPublisherBooks(req: Request, res: Response): Promise<void> {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where: { status: 'ACTIVE', publisherId: p(req.params["id"]) },
        include: {
          author: { select: { name: true } },
          publisher: { select: { name: true } },
          prices: { where: { active: true } },
          categories: { include: { category: { select: { name: true, slug: true } } } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { publicationDate: 'desc' },
      }),
      prisma.book.count({ where: { status: 'ACTIVE', publisherId: p(req.params["id"]) } }),
    ]);
    sendPaginated(res, books.map(withPrice), total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

// ─── Wishlist ─────────────────────────────────────────────────────────────────

export async function getWishlist(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    let wishlist = await prisma.wishlist.findUnique({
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
          orderBy: { addedAt: 'desc' },
        },
      },
    });
    if (!wishlist) {
      wishlist = await prisma.wishlist.create({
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
            orderBy: { addedAt: 'desc' },
          },
        },
      });
    }
    sendSuccess(res, { ...wishlist, items: wishlist.items.map((i) => ({ ...i, book: withPrice(i.book) })) });
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function addToWishlist(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const { bookId } = req.body;
  if (!bookId) { sendError(res, 'VALIDATION_ERROR', 'bookId required', 422); return; }

  try {
    let wishlist = await prisma.wishlist.findUnique({ where: { userId } });
    if (!wishlist) wishlist = await prisma.wishlist.create({ data: { userId } });

    await prisma.wishlistItem.upsert({
      where: { wishlistId_bookId: { wishlistId: wishlist.id, bookId } },
      create: { wishlistId: wishlist.id, bookId },
      update: {},
    });
    sendSuccess(res, null, 201);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function removeFromWishlist(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const bookId = p(req.params["bookId"]);

  try {
    const wishlist = await prisma.wishlist.findUnique({ where: { userId } });
    if (!wishlist) { sendError(res, 'WISHLIST_NOT_FOUND', 'Wishlist not found', 404); return; }

    await prisma.wishlistItem.deleteMany({
      where: { wishlistId: wishlist.id, bookId },
    });
    sendSuccess(res, null, 204);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

// ─── Addresses ───────────────────────────────────────────────────────────────

export async function getAddresses(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const addresses = await prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    sendSuccess(res, addresses);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function createAddress(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const { label, firstName, lastName, line1, line2, city, state, postalCode, country, phone, isDefault } = req.body;

  if (!firstName || !lastName || !line1 || !city || !state || !postalCode) {
    sendError(res, 'VALIDATION_ERROR', 'Required fields missing', 422);
    return;
  }

  try {
    if (isDefault) {
      await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
    }
    const address = await prisma.address.create({
      data: { userId, label: label ?? 'HOME', firstName, lastName, line1, line2, city, state, postalCode, country: country ?? 'India', phone, isDefault: !!isDefault },
    });
    sendSuccess(res, address, 201);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function updateAddress(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const address = await prisma.address.findUnique({ where: { id: p(req.params["id"]) } });
    if (!address || address.userId !== userId) {
      sendError(res, 'NOT_FOUND', 'Address not found', 404);
      return;
    }
    if (req.body.isDefault) {
      await prisma.address.updateMany({ where: { userId }, data: { isDefault: false } });
    }
    const updated = await prisma.address.update({ where: { id: p(req.params["id"]) }, data: req.body });
    sendSuccess(res, updated);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function deleteAddress(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const address = await prisma.address.findUnique({ where: { id: p(req.params["id"]) } });
    if (!address || address.userId !== userId) {
      sendError(res, 'NOT_FOUND', 'Address not found', 404);
      return;
    }
    await prisma.address.delete({ where: { id: p(req.params["id"]) } });
    sendSuccess(res, null, 204);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

// ─── Wallet / Gift Points ─────────────────────────────────────────────────────

export async function getWallet(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    let account = await prisma.giftPointAccount.findUnique({ where: { userId } });
    if (!account) account = await prisma.giftPointAccount.create({ data: { userId } });
    sendSuccess(res, { balance: account.balance, toInrRate: 0.1 });
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function getWalletTransactions(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const account = await prisma.giftPointAccount.findUnique({ where: { userId } });
    if (!account) { sendSuccess(res, []); return; }

    const [txs, total] = await Promise.all([
      prisma.giftPointTransaction.findMany({
        where: { accountId: account.id },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.giftPointTransaction.count({ where: { accountId: account.id } }),
    ]);
    sendPaginated(res, txs, total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

// ─── Library ─────────────────────────────────────────────────────────────────

export async function getLibrary(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const [access, total] = await Promise.all([
      prisma.ebookAccess.findMany({
        where: { userId, accessStatus: 'GRANTED' },
        include: {
          book: {
            include: {
              author: { select: { name: true } },
              assets: { select: { fileType: true, fileSize: true } },
            },
          },
        },
        orderBy: { grantedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.ebookAccess.count({ where: { userId, accessStatus: 'GRANTED' } }),
    ]);
    sendPaginated(res, access, total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function getLibraryBook(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  try {
    const access = await prisma.ebookAccess.findUnique({
      where: { userId_bookId: { userId, bookId: p(req.params["bookId"]) } },
      include: {
        book: {
          include: {
            author: { select: { name: true } },
            assets: true,
          },
        },
      },
    });
    if (!access) { sendError(res, 'ACCESS_DENIED', 'You do not own this ebook', 403); return; }
    sendSuccess(res, access);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function downloadBook(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const bookId = p(req.params["bookId"]);
  try {
    const access = await prisma.ebookAccess.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });
    if (!access || access.accessStatus !== 'GRANTED') {
      sendError(res, 'ACCESS_DENIED', 'You do not have access to this ebook', 403);
      return;
    }

    // Record download history
    await prisma.downloadHistory.create({
      data: { userId, bookId, ipAddress: req.ip, userAgent: req.headers['user-agent'] },
    });

    // In a real implementation, return a signed download URL
    // For mock: return a simulated download URL
    sendSuccess(res, {
      downloadUrl: `https://mock-cdn.bookverse.app/ebooks/${bookId}/download?token=mock_${Date.now()}`,
      expiresIn: 3600,
      message: 'Download link generated (mock)',
    });
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

// ─── Recommendations ─────────────────────────────────────────────────────────

export async function getRecommendations(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user?.id;
  try {
    const { RecommendationService } = await import('../services/recommendation.service');
    const service = new RecommendationService();
    const books = await service.getRecommendations(userId, 12);
    sendSuccess(res, books);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

// ─── Reviews ─────────────────────────────────────────────────────────────────

export async function getBookReviews(req: Request, res: Response): Promise<void> {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { bookId: p(req.params["bookId"]) },
        include: { user: { select: { firstName: true, lastName: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.review.count({ where: { bookId: p(req.params["bookId"]) } }),
    ]);
    sendPaginated(res, reviews, total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function createReview(req: Request, res: Response): Promise<void> {
  const userId = (req as AuthRequest).user!.id;
  const { rating, title, body } = req.body;
  const bookId = p(req.params["bookId"]);

  if (!rating || rating < 1 || rating > 5) {
    sendError(res, 'VALIDATION_ERROR', 'Rating must be 1-5', 422);
    return;
  }

  try {
    // Check if user purchased this book
    const access = await prisma.ebookAccess.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });

    const review = await prisma.review.upsert({
      where: { userId_bookId: { userId, bookId } },
      create: { userId, bookId, rating, title, body, verified: !!access },
      update: { rating, title, body },
    });

    // Update book rating
    const stats = await prisma.review.aggregate({
      where: { bookId },
      _avg: { rating: true },
      _count: { id: true },
    });

    await prisma.book.update({
      where: { id: bookId },
      data: { rating: stats._avg.rating ?? 0, reviewCount: stats._count.id },
    });

    sendSuccess(res, review, 201);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export async function adminGetUsers(req: Request, res: Response): Promise<void> {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        select: { id: true, email: true, firstName: true, lastName: true, status: true, createdAt: true },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ]);
    sendPaginated(res, users, total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}

export async function adminGetOrders(req: Request, res: Response): Promise<void> {
  const { page, limit } = parsePagination(req.query as Record<string, unknown>);
  try {
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        include: {
          user: { select: { email: true, firstName: true, lastName: true } },
          items: { include: { book: { select: { title: true } } } },
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.count(),
    ]);
    sendPaginated(res, orders, total, page, limit);
  } catch (err: any) {
    sendError(res, 'ERROR', err.message, 500);
  }
}
