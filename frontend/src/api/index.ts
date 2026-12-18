import api from './client';
import {
  AuthResponse, Book, BookFilters, Cart, Order, Address, Wishlist,
  Wallet, WalletTransaction, LibraryItem, Review, Category, Author,
  Publisher, PaginatedResponse, ApiResponse, Payment
} from '../types';

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const authApi = {
  register: (data: { email: string; password: string; firstName: string; lastName: string; phone?: string }) =>
    api.post<ApiResponse<AuthResponse>>('/auth/register', data).then(r => r.data),

  login: (data: { email: string; password: string }) =>
    api.post<ApiResponse<AuthResponse>>('/auth/login', data).then(r => r.data),

  logout: () =>
    api.post<ApiResponse<null>>('/auth/logout').then(r => r.data),

  getMe: () =>
    api.get<ApiResponse<AuthResponse['user']>>('/auth/me').then(r => r.data),
};

// ─── Books ────────────────────────────────────────────────────────────────────

export const bookApi = {
  getAll: (filters: BookFilters = {}) =>
    api.get<PaginatedResponse<Book>>('/books', { params: filters }).then(r => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<Book>>(`/books/${id}`).then(r => r.data),

  getRelated: (id: string) =>
    api.get<ApiResponse<Book[]>>(`/books/${id}/related`).then(r => r.data),

  search: (params: { q: string } & BookFilters) =>
    api.get<PaginatedResponse<Book>>('/books/search', { params }).then(r => r.data),

  getReviews: (bookId: string, page = 1) =>
    api.get<PaginatedResponse<Review>>(`/books/${bookId}/reviews`, { params: { page } }).then(r => r.data),

  createReview: (bookId: string, data: { rating: number; title?: string; body?: string }) =>
    api.post<ApiResponse<Review>>(`/books/${bookId}/reviews`, data).then(r => r.data),
};

// ─── Catalog ─────────────────────────────────────────────────────────────────

export const catalogApi = {
  getCategories: () =>
    api.get<ApiResponse<Category[]>>('/categories').then(r => r.data),

  getCategoryBooks: (id: string, params: BookFilters = {}) =>
    api.get<PaginatedResponse<Book>>(`/categories/${id}/books`, { params }).then(r => r.data),

  getAuthors: (params = {}) =>
    api.get<PaginatedResponse<Author>>('/authors', { params }).then(r => r.data),

  getAuthor: (id: string) =>
    api.get<ApiResponse<Author>>(`/authors/${id}`).then(r => r.data),

  getAuthorBooks: (id: string, params: BookFilters = {}) =>
    api.get<PaginatedResponse<Book>>(`/authors/${id}/books`, { params }).then(r => r.data),

  getPublishers: (params = {}) =>
    api.get<PaginatedResponse<Publisher>>('/publishers', { params }).then(r => r.data),

  getPublisher: (id: string) =>
    api.get<ApiResponse<Publisher>>(`/publishers/${id}`).then(r => r.data),

  getPublisherBooks: (id: string, params: BookFilters = {}) =>
    api.get<PaginatedResponse<Book>>(`/publishers/${id}/books`, { params }).then(r => r.data),

  getRecommendations: () =>
    api.get<ApiResponse<Book[]>>('/recommendations').then(r => r.data),
};

// ─── Cart ─────────────────────────────────────────────────────────────────────

export const cartApi = {
  get: () =>
    api.get<ApiResponse<Cart>>('/cart').then(r => r.data),

  addItem: (bookId: string, format = 'EPUB') =>
    api.post<ApiResponse<Cart>>('/cart/items', { bookId, format }).then(r => r.data),

  removeItem: (itemId: string) =>
    api.delete<ApiResponse<Cart>>(`/cart/items/${itemId}`).then(r => r.data),

  clear: () =>
    api.delete<ApiResponse<null>>('/cart').then(r => r.data),
};

// ─── Wishlist ─────────────────────────────────────────────────────────────────

export const wishlistApi = {
  get: () =>
    api.get<ApiResponse<Wishlist>>('/wishlist').then(r => r.data),

  addItem: (bookId: string) =>
    api.post<ApiResponse<null>>('/wishlist/items', { bookId }).then(r => r.data),

  removeItem: (bookId: string) =>
    api.delete<ApiResponse<null>>(`/wishlist/items/${bookId}`).then(r => r.data),
};

// ─── Addresses ───────────────────────────────────────────────────────────────

export const addressApi = {
  getAll: () =>
    api.get<ApiResponse<Address[]>>('/addresses').then(r => r.data),

  create: (data: Omit<Address, 'id'>) =>
    api.post<ApiResponse<Address>>('/addresses', data).then(r => r.data),

  update: (id: string, data: Partial<Address>) =>
    api.put<ApiResponse<Address>>(`/addresses/${id}`, data).then(r => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/addresses/${id}`).then(r => r.data),
};

// ─── Orders ───────────────────────────────────────────────────────────────────

export const orderApi = {
  getAll: (page = 1) =>
    api.get<PaginatedResponse<Order>>('/orders', { params: { page } }).then(r => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<Order>>(`/orders/${id}`).then(r => r.data),

  create: (data: {
    addressId?: string;
    paymentMethod: string;
    giftPointsToRedeem?: number;
    couponCode?: string;
  }) =>
    api.post<ApiResponse<Order>>('/orders', data).then(r => r.data),

  confirm: (id: string) =>
    api.post<ApiResponse<Order>>(`/orders/${id}/confirm`).then(r => r.data),

  cancel: (id: string) =>
    api.post<ApiResponse<Order>>(`/orders/${id}/cancel`).then(r => r.data),
};

// ─── Payments ─────────────────────────────────────────────────────────────────

export const paymentApi = {
  initiate: (orderId: string, paymentMethod: string) =>
    api.post<ApiResponse<Payment>>('/payments/initiate', { orderId, paymentMethod }).then(r => r.data),

  confirm: (paymentId: string) =>
    api.post<ApiResponse<{ payment: Payment; success: boolean; message: string }>>(`/payments/${paymentId}/confirm`).then(r => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<Payment>>(`/payments/${id}`).then(r => r.data),
};

// ─── Wallet ───────────────────────────────────────────────────────────────────

export const walletApi = {
  get: () =>
    api.get<ApiResponse<Wallet>>('/wallet').then(r => r.data),

  getTransactions: (page = 1) =>
    api.get<PaginatedResponse<WalletTransaction>>('/wallet/transactions', { params: { page } }).then(r => r.data),
};

// ─── Library ─────────────────────────────────────────────────────────────────

export const libraryApi = {
  getAll: (page = 1) =>
    api.get<PaginatedResponse<LibraryItem>>('/library', { params: { page } }).then(r => r.data),

  getBook: (bookId: string) =>
    api.get<ApiResponse<LibraryItem>>(`/library/${bookId}`).then(r => r.data),

  download: (bookId: string) =>
    api.get<ApiResponse<{ downloadUrl: string; expiresIn: number; message: string }>>(`/library/${bookId}/download`).then(r => r.data),
};
