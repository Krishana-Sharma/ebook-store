import { Request } from 'express';

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: string[];
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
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

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  pagination?: PaginatedResult<T>['pagination'];
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  timestamp: string;
}

export type SortOrder = 'asc' | 'desc';

export interface BookFilters {
  categoryId?: string;
  authorId?: string;
  publisherId?: string;
  priceMin?: number;
  priceMax?: number;
  rating?: number;
  language?: string;
  format?: string;
  featured?: boolean;
  bestSeller?: boolean;
  newLaunch?: boolean;
  search?: string;
}

export interface BookSortOptions {
  sortBy?: 'relevance' | 'price_asc' | 'price_desc' | 'rating' | 'newest' | 'best_selling';
}
