import { Router } from 'express';
import {
  getBooks, getBook, createBook, updateBook, deleteBook, searchBooks, getRelatedBooks
} from '../controllers/book.controller';
import {
  getBookReviews, createReview
} from '../controllers/catalog.controller';
import { authenticate, requireRole, optionalAuth } from '../middleware/auth';

const router = Router();

router.get('/', optionalAuth, getBooks);
router.get('/search', optionalAuth, searchBooks);
router.get('/:id', optionalAuth, getBook);
router.get('/:id/related', optionalAuth, getRelatedBooks);
router.get('/:bookId/reviews', getBookReviews);
router.post('/:bookId/reviews', authenticate, createReview);
router.post('/', authenticate, requireRole('ADMIN'), createBook);
router.put('/:id', authenticate, requireRole('ADMIN'), updateBook);
router.delete('/:id', authenticate, requireRole('ADMIN'), deleteBook);

export default router;
