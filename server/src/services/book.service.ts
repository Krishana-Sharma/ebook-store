import { prisma } from '../config/database';
import { BookFilters, BookSortOptions } from '../types';

const bookInclude = {
  author: { select: { id: true, name: true, slug: true } },
  publisher: { select: { id: true, name: true, slug: true } },
  imprint: { select: { id: true, name: true, slug: true } },
  categories: {
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  },
  prices: { where: { active: true } },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function effectivePrice(prices: any[] | undefined): number {
  const price = prices?.find((p) => p.format === 'EPUB' && p.active) ?? prices?.[0];
  return price?.discountPrice ?? price?.price ?? 0;
}

/**
 * Adds the display price fields the frontend expects (price, originalPrice,
 * discountPrice, currency, format) to a raw Prisma book that includes `prices`.
 * Used by endpoints that return raw books (wishlist, author/publisher books, recommendations).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function withPrice<T extends { prices?: any[] }>(book: T) {
  const price = book.prices?.find((p) => p.format === 'EPUB' && p.active) ?? book.prices?.[0];
  return {
    ...book,
    price: price?.discountPrice ?? price?.price ?? 0,
    originalPrice: price?.price ?? 0,
    discountPrice: price?.discountPrice ?? null,
    currency: price?.currency ?? 'INR',
    format: price?.format ?? 'EPUB',
  };
}

export class BookService {
  async findAll(filters: BookFilters & BookSortOptions, page: number, limit: number) {
    const where = this.buildWhereClause(filters);
    return this.findPage(where, filters.sortBy, page, limit);
  }

  // Prisma cannot order by a value in a one-to-many relation (prices), so price
  // sorts are done on the server: sort lightweight rows, then load only the page.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private async findPage(where: any, sortBy: string | undefined, page: number, limit: number) {
    if (sortBy === 'price_asc' || sortBy === 'price_desc') {
      const rows = await prisma.book.findMany({
        where,
        select: { id: true, title: true, prices: { where: { active: true } } },
      });
      const dir = sortBy === 'price_asc' ? 1 : -1;
      const ids = rows
        .map((r) => ({ id: r.id, title: r.title, price: effectivePrice(r.prices) }))
        .sort((a, b) => dir * (a.price - b.price) || a.title.localeCompare(b.title))
        .slice((page - 1) * limit, page * limit)
        .map((r) => r.id);

      const books = await prisma.book.findMany({ where: { id: { in: ids } }, include: bookInclude });
      const byId = new Map(books.map((b) => [b.id, b]));
      const ordered = ids.map((id) => byId.get(id)).filter((b) => b !== undefined);
      return { books: ordered.map(this.formatBook), total: rows.length };
    }

    const orderBy = this.buildOrderBy(sortBy);
    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where,
        include: bookInclude,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.book.count({ where }),
    ]);

    return { books: books.map(this.formatBook), total };
  }

  async findById(id: string) {
    const book = await prisma.book.findUnique({
      where: { id },
      include: {
        ...bookInclude,
        reviews: {
          include: { user: { select: { firstName: true, lastName: true } } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        assets: { select: { id: true, fileType: true, fileSize: true, version: true } },
      },
    });
    if (!book) throw { code: 'BOOK_NOT_FOUND', message: 'Book not found', status: 404 };
    return this.formatBook(book);
  }

  async findBySlug(slug: string) {
    const book = await prisma.book.findUnique({
      where: { slug },
      include: bookInclude,
    });
    if (!book) throw { code: 'BOOK_NOT_FOUND', message: 'Book not found', status: 404 };
    return this.formatBook(book);
  }

  async search(query: string, filters: BookFilters & BookSortOptions, page: number, limit: number) {
    const searchWhere: any = {
      status: 'ACTIVE',
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { isbn: { contains: query, mode: 'insensitive' } },
        { author: { name: { contains: query, mode: 'insensitive' } } },
        { publisher: { name: { contains: query, mode: 'insensitive' } } },
        { categories: { some: { category: { name: { contains: query, mode: 'insensitive' } } } } },
      ],
    };

    const filterWhere = this.buildWhereClause(filters);
    const where: any = { AND: [searchWhere, filterWhere] };
    return this.findPage(where, filters.sortBy, page, limit);
  }

  async getRelated(bookId: string, limit = 8) {
    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: { categories: true },
    });
    if (!book) return [];

    const categoryIds = book.categories.map((c) => c.categoryId);

    const related = await prisma.book.findMany({
      where: {
        id: { not: bookId },
        status: 'ACTIVE',
        OR: [
          { categories: { some: { categoryId: { in: categoryIds } } } },
          { authorId: book.authorId },
          { publisherId: book.publisherId },
        ],
      },
      include: bookInclude,
      take: limit,
      orderBy: { rating: 'desc' },
    });

    return related.map(this.formatBook);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async create(data: any) {
    const book = await prisma.book.create({ data, include: bookInclude });
    return this.formatBook(book);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async update(id: string, data: any) {
    const book = await prisma.book.update({ where: { id }, data, include: bookInclude });
    return this.formatBook(book);
  }

  async delete(id: string) {
    await prisma.book.update({ where: { id }, data: { status: 'INACTIVE' } });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private buildWhereClause(filters: BookFilters): any {
    const where: any = { status: 'ACTIVE' };

    if (filters.categoryId) {
      where.categories = { some: { categoryId: filters.categoryId } };
    }
    if (filters.authorId) where.authorId = filters.authorId;
    if (filters.publisherId) where.publisherId = filters.publisherId;
    if (filters.language) where.language = { equals: filters.language, mode: 'insensitive' };
    if (filters.featured) where.featured = true;
    if (filters.bestSeller) where.bestSeller = true;
    if (filters.newLaunch) where.newLaunch = true;
    if (filters.rating) where.rating = { gte: filters.rating };

    if (filters.priceMin !== undefined || filters.priceMax !== undefined) {
      where.prices = {
        some: {
          active: true,
          price: {
            ...(filters.priceMin !== undefined && { gte: filters.priceMin }),
            ...(filters.priceMax !== undefined && { lte: filters.priceMax }),
          },
        },
      };
    }

    return where;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private buildOrderBy(sortBy?: string): any {
    switch (sortBy) {
      case 'rating': return { rating: 'desc' };
      case 'newest': return { publicationDate: 'desc' };
      case 'best_selling': return { reviewCount: 'desc' };
      default: return { createdAt: 'desc' };
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private formatBook(book: any) {
    const epubPrice = book.prices?.find((p: any) => p.format === 'EPUB' && p.active);
    const price = epubPrice ?? book.prices?.[0]; // keep in sync with effectivePrice()

    return {
      id: book.id,
      title: book.title,
      slug: book.slug,
      description: book.description,
      isbn: book.isbn,
      coverImageUrl: book.coverImageUrl,
      language: book.language,
      publicationDate: book.publicationDate,
      pageCount: book.pageCount,
      rating: book.rating,
      reviewCount: book.reviewCount,
      featured: book.featured,
      bestSeller: book.bestSeller,
      newLaunch: book.newLaunch,
      status: book.status,
      createdAt: book.createdAt,
      updatedAt: book.updatedAt,
      author: book.author,
      publisher: book.publisher,
      imprint: book.imprint,
      categories: book.categories?.map((c: any) => c.category) ?? [],
      prices: book.prices ?? [],
      price: price?.discountPrice ?? price?.price ?? 0,
      originalPrice: price?.price ?? 0,
      discountPrice: price?.discountPrice ?? null,
      currency: price?.currency ?? 'INR',
      format: price?.format ?? 'EPUB',
      reviews: book.reviews,
      assets: book.assets,
    };
  }
}
