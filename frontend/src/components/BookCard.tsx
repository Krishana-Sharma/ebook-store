import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Book } from '../types';
import { StarRating, PriceDisplay, Badge } from './ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cartApi, wishlistApi } from '../api';
import { useAuth } from '../features/auth/AuthContext';
import { useToast } from './ui/Toast';

interface BookCardProps {
  book: Book;
  wishlistBookIds?: Set<string>;
}

export function BookCard({ book, wishlistBookIds }: BookCardProps) {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();

  const cartMutation = useMutation({
    mutationFn: () => cartApi.addItem(book.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      toast.success(`"${book.title}" added to cart!`);
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message ?? 'Failed to add to cart';
      if (msg.includes('own')) {
        toast.info('You already own this ebook');
      } else if (msg.includes('cart')) {
        toast.info('Already in cart');
      } else {
        toast.error(msg);
      }
    },
  });

  const wishlistMutation = useMutation({
    mutationFn: () => wishlistBookIds?.has(book.id)
      ? wishlistApi.removeItem(book.id)
      : wishlistApi.addItem(book.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wishlist'] });
      toast.success(wishlistBookIds?.has(book.id) ? 'Removed from wishlist' : 'Added to wishlist');
    },
    onError: () => toast.error('Failed to update wishlist'),
  });

  const isWishlisted = wishlistBookIds?.has(book.id) ?? false;
  const price = book.price ?? 0;
  const originalPrice = book.originalPrice ?? 0;
  const discountPct = originalPrice > price && originalPrice > 0
    ? Math.round((1 - price / originalPrice) * 100) : 0;

  function handleAddToCart(e: React.MouseEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    cartMutation.mutate();
  }

  function handleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    wishlistMutation.mutate();
  }

  return (
    <article className="book-card">
      <Link to={`/book/${book.id}`} className="book-card-cover" aria-label={`View ${book.title}`}>
        {book.coverImageUrl ? (
          <img src={book.coverImageUrl} alt={`Cover of ${book.title}`} loading="lazy" />
        ) : (
          <div className="book-card-cover-placeholder" aria-hidden="true">📖</div>
        )}
        <div className="book-card-badges">
          {book.bestSeller && <span className="badge badge-accent">Bestseller</span>}
          {book.newLaunch && <span className="badge badge-blue">New</span>}
          {discountPct >= 20 && <span className="badge badge-red">{discountPct}% off</span>}
        </div>
        <button
          className={`book-card-wishlist ${isWishlisted ? 'active' : ''}`}
          onClick={handleWishlist}
          aria-label={isWishlisted ? `Remove ${book.title} from wishlist` : `Add ${book.title} to wishlist`}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill={isWishlisted ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>
      </Link>

      <div className="book-card-body">
        <Link to={`/book/${book.id}`}>
          <h3 className="book-card-title">{book.title}</h3>
        </Link>
        <Link to={`/catalog/author/${book.author?.id}`} className="book-card-author" onClick={e => e.stopPropagation()}>
          {book.author?.name}
        </Link>
        {book.categories?.[0] && (
          <Link to={`/catalog/category/${book.categories[0].id}`} className="book-card-category" onClick={e => e.stopPropagation()}>
            {book.categories[0].name}
          </Link>
        )}
        <div className="book-card-rating">
          <StarRating rating={book.rating} />
          <span>({book.reviewCount.toLocaleString()})</span>
        </div>
        <div className="book-card-price">
          <PriceDisplay price={book.price} originalPrice={book.originalPrice} />
          <div style={{ marginTop: '0.3rem' }}>
            <Badge variant="blue">EPUB</Badge>
            <span style={{ marginLeft: '0.4rem', fontSize: '0.72rem', color: 'var(--green)' }}>⚡ Instant Access</span>
          </div>
        </div>
      </div>

      <div className="book-card-actions">
        <Link to={`/book/${book.id}`} className="btn btn-secondary btn-sm">Details</Link>
        <button
          className="btn btn-primary btn-sm"
          onClick={handleAddToCart}
          disabled={cartMutation.isPending}
          aria-label={`Add ${book.title} to cart`}
        >
          {cartMutation.isPending ? '…' : '+ Cart'}
        </button>
      </div>
    </article>
  );
}
