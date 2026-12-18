import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { wishlistApi, cartApi } from '../api';
import { LoadingCenter, EmptyState, PriceDisplay, StarRating } from '../components/ui';
import { useToast } from '../components/ui/Toast';

export function WishlistPage() {
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: () => wishlistApi.get(),
  });

  const removeMutation = useMutation({
    mutationFn: (bookId: string) => wishlistApi.removeItem(bookId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['wishlist'] }); toast.success('Removed from wishlist'); },
    onError: () => toast.error('Failed to remove'),
  });

  const cartMutation = useMutation({
    mutationFn: (bookId: string) => cartApi.addItem(bookId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); toast.success('Added to cart!'); },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message ?? 'Failed';
      if (msg.includes('own')) toast.info('Already in library');
      else if (msg.includes('cart')) toast.info('Already in cart');
      else toast.error(msg);
    },
  });

  if (isLoading) return <div className="page-container"><LoadingCenter /></div>;
  const items = data?.data?.items ?? [];

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">Wishlist</span>
      </nav>

      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>My Wishlist ({items.length})</h1>

      {items.length === 0 ? (
        <EmptyState icon="🤍" title="Your wishlist is empty" text="Save books you love to your wishlist." action={<Link to="/catalog" className="btn btn-primary">Browse Books</Link>} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          {items.map(item => (
            <article key={item.bookId} style={{ display: 'flex', gap: '1.25rem', padding: '1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', alignItems: 'flex-start' }}>
              <Link to={`/book/${item.bookId}`}>
                <img src={item.book.coverImageUrl} alt={item.book.title} style={{ width: '80px', height: '120px', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />
              </Link>
              <div style={{ flex: 1, minWidth: 0 }}>
                <Link to={`/book/${item.bookId}`}>
                  <h3 style={{ fontWeight: 600, marginBottom: '0.3rem' }}>{item.book.title}</h3>
                </Link>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '0.4rem' }}>{item.book.author?.name}</p>
                <StarRating rating={item.book.rating} count={item.book.reviewCount} />
                <div style={{ marginTop: '0.5rem' }}>
                  <PriceDisplay price={item.book.price} originalPrice={item.book.originalPrice} />
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flexShrink: 0 }}>
                <button className="btn btn-primary btn-sm" onClick={() => cartMutation.mutate(item.bookId)} disabled={cartMutation.isPending}>Add to Cart</button>
                <button className="btn btn-ghost btn-sm" onClick={() => removeMutation.mutate(item.bookId)} style={{ color: 'var(--red)', fontSize: '0.8rem' }}>Remove</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
