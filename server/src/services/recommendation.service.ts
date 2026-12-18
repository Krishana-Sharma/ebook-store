import { prisma } from '../config/database';
import { withPrice } from './book.service';

// ─── Recommendation Engine Interface ─────────────────────────────────────────

export interface IRecommendationEngine {
  getRecommendationsForUser(userId: string, limit?: number): Promise<string[]>;
}

// ─── History-Based Recommendation Engine ────────────────────────────────────

export class HistoryBasedRecommendationEngine implements IRecommendationEngine {
  async getRecommendationsForUser(userId: string, limit = 10): Promise<string[]> {
    // Get books user already owns
    const ownedBookIds = await prisma.ebookAccess
      .findMany({ where: { userId }, select: { bookId: true } })
      .then((r) => r.map((x) => x.bookId));

    if (ownedBookIds.length === 0) {
      // For new users, return popular books
      const popular = await prisma.book.findMany({
        where: { status: 'ACTIVE', id: { notIn: ownedBookIds } },
        orderBy: [{ reviewCount: 'desc' }, { rating: 'desc' }],
        take: limit,
        select: { id: true },
      });
      return popular.map((b) => b.id);
    }

    // Get categories, authors, publishers from owned books
    const ownedBooks = await prisma.book.findMany({
      where: { id: { in: ownedBookIds } },
      include: { categories: true },
    });

    const authorIds = [...new Set(ownedBooks.map((b) => b.authorId))];
    const publisherIds = [...new Set(ownedBooks.map((b) => b.publisherId))];
    const categoryIds = [
      ...new Set(ownedBooks.flatMap((b) => b.categories.map((c) => c.categoryId))),
    ];

    const candidates = await prisma.book.findMany({
      where: {
        status: 'ACTIVE',
        id: { notIn: ownedBookIds },
        OR: [
          { authorId: { in: authorIds } },
          { publisherId: { in: publisherIds } },
          { categories: { some: { categoryId: { in: categoryIds } } } },
        ],
      },
      orderBy: [{ rating: 'desc' }, { reviewCount: 'desc' }],
      take: limit * 3,
      select: { id: true },
    });

    // Return up to limit recommendations
    return candidates.slice(0, limit).map((b) => b.id);
  }
}

// ─── Recommendation Service ───────────────────────────────────────────────────

export class RecommendationService {
  private engine: IRecommendationEngine;

  constructor(engine?: IRecommendationEngine) {
    this.engine = engine ?? new HistoryBasedRecommendationEngine();
  }

  async getRecommendations(userId?: string, limit = 10) {
    let bookIds: string[];

    if (userId) {
      bookIds = await this.engine.getRecommendationsForUser(userId, limit);
    } else {
      // Guest: return top rated books
      const popular = await prisma.book.findMany({
        where: { status: 'ACTIVE' },
        orderBy: [{ rating: 'desc' }, { reviewCount: 'desc' }],
        take: limit,
        select: { id: true },
      });
      bookIds = popular.map((b) => b.id);
    }

    if (!bookIds.length) return [];

    const books = await prisma.book.findMany({
      where: { id: { in: bookIds } },
      include: {
        author: { select: { name: true } },
        publisher: { select: { name: true } },
        categories: { include: { category: { select: { name: true, slug: true } } } },
        prices: { where: { active: true } },
      },
    });

    return books.map(withPrice);
  }
}
