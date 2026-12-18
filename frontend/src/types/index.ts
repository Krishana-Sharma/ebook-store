// ─── Core Types ───────────────────────────────────────────────────────────────

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  status: string;
  roles: string[];
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

// ─── Book Types ───────────────────────────────────────────────────────────────

export interface Author {
  id: string;
  name: string;
  slug: string;
  bio?: string;
  photoUrl?: string;
}

export interface Publisher {
  id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
}

export interface BookPrice {
  id: string;
  format: BookFormat;
  price: number;
  discountPrice?: number;
  currency: string;
  active: boolean;
}

export type BookFormat = 'EPUB' | 'PDF' | 'MOBI' | 'AZW';

export interface Book {
  id: string;
  title: string;
  slug: string;
  description: string;
  isbn: string;
  coverImageUrl: string;
  language: string;
  publicationDate: string;
  pageCount: number;
  rating: number;
  reviewCount: number;
  featured: boolean;
  bestSeller: boolean;
  newLaunch: boolean;
  author: Pick<Author, 'id' | 'name' | 'slug'>;
  publisher: Pick<Publisher, 'id' | 'name' | 'slug'>;
  categories: Pick<Category, 'id' | 'name' | 'slug'>[];
  prices: BookPrice[];
  price: number;
  originalPrice: number;
  discountPrice?: number;
  currency: string;
  format: BookFormat;
  reviews?: Review[];
  assets?: EbookAsset[];
}

export interface Review {
  id: string;
  rating: number;
  title?: string;
  body?: string;
  verified: boolean;
  createdAt: string;
  user: { firstName: string; lastName: string };
}

export interface EbookAsset {
  id: string;
  fileType: BookFormat;
  fileSize: number;
  version: string;
}

// ─── Cart Types ───────────────────────────────────────────────────────────────

export interface CartItem {
  id: string;
  bookId: string;
  format: BookFormat;
  quantity: number;
  unitPrice: number;
  book: {
    id: string;
    title: string;
    slug: string;
    coverImageUrl: string;
    author: { name: string };
    categories: Pick<Category, 'name'>[];
    originalPrice?: number;
    discountPrice?: number;
  };
}

export interface Cart {
  id: string;
  status: string;
  items: CartItem[];
  subtotal: number;
  itemCount: number;
}

// ─── Order Types ──────────────────────────────────────────────────────────────

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'REFUNDED';
export type PaymentStatus = 'INITIATED' | 'PROCESSING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'REFUNDED';
export type PaymentMethod = 'CREDIT_CARD' | 'DEBIT_CARD' | 'UPI' | 'NET_BANKING' | 'WALLET' | 'GIFT_POINTS' | 'MIXED';

export interface OrderItem {
  id: string;
  bookId: string;
  format: BookFormat;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
  book: {
    title: string;
    coverImageUrl: string;
    author?: { name: string };
    publisher?: { name: string };
  };
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  giftPointsRedeemed: number;
  giftPointsDiscount: number;
  couponDiscount: number;
  tax: number;
  total: number;
  paymentStatus: PaymentStatus;
  createdAt: string;
  items: OrderItem[];
  address?: Address;
  payments?: Payment[];
}

export interface Payment {
  id: string;
  paymentMethod: PaymentMethod;
  transactionId?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  createdAt: string;
}

// ─── Address Types ────────────────────────────────────────────────────────────

export interface Address {
  id: string;
  label: 'HOME' | 'WORK' | 'OTHER';
  firstName: string;
  lastName: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone?: string;
  isDefault: boolean;
}

// ─── Wishlist Types ───────────────────────────────────────────────────────────

export interface WishlistItem {
  bookId: string;
  addedAt: string;
  book: Book;
}

export interface Wishlist {
  id: string;
  items: WishlistItem[];
}

// ─── Wallet Types ─────────────────────────────────────────────────────────────

export interface Wallet {
  balance: number;
  toInrRate: number;
}

export interface WalletTransaction {
  id: string;
  type: 'EARNED' | 'REDEEMED' | 'EXPIRED' | 'REFUNDED' | 'BONUS';
  points: number;
  reference?: string;
  notes?: string;
  createdAt: string;
}

// ─── Library Types ────────────────────────────────────────────────────────────

export interface LibraryItem {
  id: string;
  bookId: string;
  orderId: string;
  accessStatus: 'GRANTED' | 'REVOKED' | 'EXPIRED';
  grantedAt: string;
  book: {
    id: string;
    title: string;
    coverImageUrl: string;
    author: { name: string };
    assets: { fileType: BookFormat; fileSize: number }[];
  };
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
  };
  timestamp: string;
}

// ─── Filter Types ─────────────────────────────────────────────────────────────

export interface BookFilters {
  categoryId?: string;
  authorId?: string;
  publisherId?: string;
  priceMin?: number;
  priceMax?: number;
  rating?: number;
  language?: string;
  format?: BookFormat;
  featured?: boolean;
  bestSeller?: boolean;
  newLaunch?: boolean;
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'newest' | 'best_selling';
  page?: number;
  limit?: number;
}

export interface SearchParams extends BookFilters {
  q?: string;
}
