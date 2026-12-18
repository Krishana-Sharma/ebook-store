import { Router } from 'express';
import {
  getCategories, getCategoryBooks,
  getAuthors, getAuthor, getAuthorBooks,
  getPublishers, getPublisher, getPublisherBooks,
  getWishlist, addToWishlist, removeFromWishlist,
  getAddresses, createAddress, updateAddress, deleteAddress,
  getWallet, getWalletTransactions,
  getLibrary, getLibraryBook, downloadBook,
  getRecommendations,
  adminGetUsers, adminGetOrders,
} from '../controllers/catalog.controller';
import {
  createOrder, confirmOrder, getOrders, getOrder, cancelOrder,
  initiatePayment, confirmPayment, getPayment,
} from '../controllers/order.controller';
import { getCart, addToCart, removeFromCart, clearCart } from '../controllers/cart.controller';
import { authenticate, requireRole, optionalAuth } from '../middleware/auth';

const router = Router();

// Categories
router.get('/categories', getCategories);
router.get('/categories/:id/books', getCategoryBooks);

// Authors
router.get('/authors', getAuthors);
router.get('/authors/:id', getAuthor);
router.get('/authors/:id/books', getAuthorBooks);

// Publishers
router.get('/publishers', getPublishers);
router.get('/publishers/:id', getPublisher);
router.get('/publishers/:id/books', getPublisherBooks);

// Cart
router.get('/cart', authenticate, getCart);
router.post('/cart/items', authenticate, addToCart);
router.delete('/cart/items/:id', authenticate, removeFromCart);
router.delete('/cart', authenticate, clearCart);

// Wishlist
router.get('/wishlist', authenticate, getWishlist);
router.post('/wishlist/items', authenticate, addToWishlist);
router.delete('/wishlist/items/:bookId', authenticate, removeFromWishlist);

// Addresses
router.get('/addresses', authenticate, getAddresses);
router.post('/addresses', authenticate, createAddress);
router.put('/addresses/:id', authenticate, updateAddress);
router.delete('/addresses/:id', authenticate, deleteAddress);

// Orders
router.get('/orders', authenticate, getOrders);
router.post('/orders', authenticate, createOrder);
router.get('/orders/:id', authenticate, getOrder);
router.post('/orders/:id/cancel', authenticate, cancelOrder);
router.post('/orders/:id/confirm', authenticate, confirmOrder);

// Payments
router.post('/payments/initiate', authenticate, initiatePayment);
router.post('/payments/:id/confirm', authenticate, confirmPayment);
router.get('/payments/:id', authenticate, getPayment);

// Wallet/Gift Points
router.get('/wallet', authenticate, getWallet);
router.get('/wallet/transactions', authenticate, getWalletTransactions);

// Library
router.get('/library', authenticate, getLibrary);
router.get('/library/:bookId', authenticate, getLibraryBook);
router.get('/library/:bookId/download', authenticate, downloadBook);

// Recommendations
router.get('/recommendations', optionalAuth, getRecommendations);

// Admin
router.get('/admin/users', authenticate, requireRole('ADMIN'), adminGetUsers);
router.get('/admin/orders', authenticate, requireRole('ADMIN'), adminGetOrders);

export default router;
