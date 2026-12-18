import { Request, Response } from 'express';
import { BookService } from '../services/book.service';
import { sendSuccess, sendError, sendPaginated, parsePagination } from '../utils/response';

const bookService = new BookService();

function str(val: string | string[] | undefined): string {
  return Array.isArray(val) ? val[0] : (val ?? '');
}

export async function getBooks(req: Request, res: Response): Promise<void> {
  try {
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const filters = {
      categoryId: str(req.query.categoryId as string),
      authorId: str(req.query.authorId as string),
      publisherId: str(req.query.publisherId as string),
      priceMin: req.query.priceMin ? parseFloat(str(req.query.priceMin as string)) : undefined,
      priceMax: req.query.priceMax ? parseFloat(str(req.query.priceMax as string)) : undefined,
      rating: req.query.rating ? parseFloat(str(req.query.rating as string)) : undefined,
      language: str(req.query.language as string),
      format: str(req.query.format as string),
      featured: req.query.featured === 'true',
      bestSeller: req.query.bestSeller === 'true',
      newLaunch: req.query.newLaunch === 'true',
      sortBy: str(req.query.sortBy as string) as any,
    };

    const { books, total } = await bookService.findAll(filters, page, limit);
    sendPaginated(res, books, total, page, limit);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 500);
  }
}

export async function getBook(req: Request, res: Response): Promise<void> {
  try {
    const book = await bookService.findById(str(req.params.id));
    sendSuccess(res, book);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 404);
  }
}

export async function getRelatedBooks(req: Request, res: Response): Promise<void> {
  try {
    const books = await bookService.getRelated(str(req.params.id));
    sendSuccess(res, books);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 500);
  }
}

export async function searchBooks(req: Request, res: Response): Promise<void> {
  try {
    const query = str(req.query.q as string);
    const { page, limit } = parsePagination(req.query as Record<string, unknown>);
    const filters = {
      categoryId: str(req.query.categoryId as string),
      authorId: str(req.query.authorId as string),
      publisherId: str(req.query.publisherId as string),
      priceMin: req.query.priceMin ? parseFloat(str(req.query.priceMin as string)) : undefined,
      priceMax: req.query.priceMax ? parseFloat(str(req.query.priceMax as string)) : undefined,
      rating: req.query.rating ? parseFloat(str(req.query.rating as string)) : undefined,
      sortBy: str(req.query.sortBy as string) as any,
    };

    const { books, total } = await bookService.search(query, filters, page, limit);
    sendPaginated(res, books, total, page, limit);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 500);
  }
}

export async function createBook(req: Request, res: Response): Promise<void> {
  try {
    const book = await bookService.create(req.body);
    sendSuccess(res, book, 201);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function updateBook(req: Request, res: Response): Promise<void> {
  try {
    const book = await bookService.update(str(req.params.id), req.body);
    sendSuccess(res, book);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}

export async function deleteBook(req: Request, res: Response): Promise<void> {
  try {
    await bookService.delete(str(req.params.id));
    sendSuccess(res, null, 204);
  } catch (err: any) {
    sendError(res, err.code ?? 'ERROR', err.message, err.status ?? 400);
  }
}
