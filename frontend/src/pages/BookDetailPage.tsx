import React from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bookApi, cartApi, wishlistApi } from '../api';
import { StarRating, LoadingCenter, Badge, FormatBadge, EmptyState, PriceDisplay } from '../components/ui';
import { BookCard } from '../components/BookCard';
import { useAuth } from '../features/auth/AuthContext';
import { useToast } from '../components/ui/Toast';
import { useWishlistIds } from '../hooks/useWishlist';

export function BookDetailPage() {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const { wishlistIds } = useWishlistIds();

  const { data, isLoading, error } = useQuery({
    queryKey: ['book', bookId],
    queryFn: () => bookApi.getById(bookId!),
    enabled: !!bookId,
  });

  const { data: relatedData } = useQuery({
    queryKey: ['book-related', bookId],
    queryFn: () => bookApi.getRelated(bookId!),
    enabled: !!bookId,
    staleTime: 60000,
  });

  const cartMutation = useMutation({
    mutationFn: () => cartApi.addItem(bookId!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      toast.success('Added to cart!');
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message ?? 'Failed to add to cart';
      if (msg.includes('own')) toast.info('You already own this ebook — check your Library');
      else if (msg.includes('cart')) toast.info('Already in cart');
      else toast.error(msg);
    },
  });

  const wishlistMutation = useMutation({
    mutationFn: () => wishlistIds.has(bookId!)
      ? wishlistApi.removeItem(bookId!)
      : wishlistApi.addItem(bookId!),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['wishlist'] });
      toast.success(wishlistIds.has(bookId!) ? 'Removed from wishlist' : 'Added to wishlist');
    },
  });

  if (isLoading) return <div className="page-container"><LoadingCenter /></div>;
  if (error || !data?.data) return (
    <div className="page-container">
      <EmptyState icon="😕" title="Book not found" text="This book does not exist or is unavailable." action={<Link to="/catalog" className="btn btn-primary">Browse Catalog</Link>} />
    </div>
  );

  const book = data.data;
  const related = relatedData?.data ?? [];
  const isWishlisted = wishlistIds.has(bookId!);
  const discountPct = book.originalPrice && book.originalPrice > book.price
    ? Math.round((1 - book.price / book.originalPrice) * 100) : 0;

  function handleAddToCart() {
    if (!isAuthenticated) { navigate('/login', { state: { from: `/book/${bookId}` } }); return; }
    cartMutation.mutate();
  }
  function handleBuyNow() {
    if (!isAuthenticated) { navigate('/login', { state: { from: `/book/${bookId}` } }); return; }
    cartMutation.mutate();
    navigate('/cart');
  }
  function handleWishlist() {
    if (!isAuthenticated) { navigate('/login', { state: { from: `/book/${bookId}` } }); return; }
    wishlistMutation.mutate();
  }

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <Link to="/catalog">Catalog</Link>
        {book.categories?.[0] && (
          <>
            <span className="breadcrumb-sep">/</span>
            <Link to={`/catalog/category/${book.categories[0].id}`}>{book.categories[0].name}</Link>
          </>
        )}
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">{book.title}</span>
      </nav>

      <div className="book-detail-layout" style={{ marginBottom: '3rem' }}>
        <div>
          <img
            src={book.coverImageUrl}
            alt={`Cover of ${book.title}`}
            className="book-detail-cover"
          />
        </div>

        <div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
            {book.bestSeller && <Badge variant="accent">Bestseller</Badge>}
            {book.newLaunch && <Badge variant="blue">New Launch</Badge>}
            {discountPct > 0 && <Badge variant="red">{discountPct}% off</Badge>}
            <FormatBadge format={book.format} />
          </div>

          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.2, marginBottom: '0.5rem' }}>{book.title}</h1>

          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '0.75rem' }}>
            <Link to={`/catalog/author/${book.author?.id}`} style={{ color: 'var(--accent)', fontWeight: 600 }}>
              {book.author?.name}
            </Link>
            <span style={{ color: 'var(--text-dim)' }}>|</span>
            <Link to={`/catalog/publisher/${book.publisher?.id}`} style={{ color: 'var(--text-muted)' }}>
              {book.publisher?.name}
            </Link>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <StarRating rating={book.rating} size="lg" />
            <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{book.rating.toFixed(1)} ({book.reviewCount.toLocaleString()} reviews)</span>
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <PriceDisplay price={book.price} originalPrice={book.originalPrice} />
            <p style={{ fontSize: '0.85rem', color: 'var(--green)', marginTop: '0.4rem' }}>
              ⚡ Instant access after purchase
            </p>
          </div>

          <div className="book-actions" style={{ marginBottom: '1.5rem' }}>
            <button className="btn btn-primary btn-lg" onClick={handleAddToCart} disabled={cartMutation.isPending}>
              {cartMutation.isPending ? 'Adding…' : '🛒 Add to Cart'}
            </button>
            <button className="btn btn-secondary btn-lg" onClick={handleBuyNow}>
              ⚡ Buy Now
            </button>
            <button
              className="btn btn-secondary"
              onClick={handleWishlist}
              aria-pressed={isWishlisted}
            >
              {isWishlisted ? '❤️ In Wishlist' : '🤍 Add to Wishlist'}
            </button>
          </div>

          <div className="book-detail-meta">
            <div className="book-meta-item">
              <span className="book-meta-label">Language</span>
              <span className="book-meta-value">{book.language}</span>
            </div>
            <div className="book-meta-item">
              <span className="book-meta-label">Pages</span>
              <span className="book-meta-value">{book.pageCount.toLocaleString()}</span>
            </div>
            <div className="book-meta-item">
              <span className="book-meta-label">Published</span>
              <span className="book-meta-value">{new Date(book.publicationDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'short' })}</span>
            </div>
            <div className="book-meta-item">
              <span className="book-meta-label">ISBN</span>
              <span className="book-meta-value" style={{ fontSize: '0.8rem' }}>{book.isbn}</span>
            </div>
            <div className="book-meta-item">
              <span className="book-meta-label">Format</span>
              <span className="book-meta-value"><FormatBadge format={book.format} /></span>
            </div>
            <div className="book-meta-item">
              <span className="book-meta-label">Categories</span>
              <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                {book.categories?.map(c => (
                  <Link key={c.id} to={`/catalog/category/${c.id}`} style={{ color: 'var(--accent)', fontSize: '0.8rem' }}>{c.name}</Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      <section aria-labelledby="desc-heading" style={{ marginBottom: '2.5rem' }}>
        <h2 id="desc-heading" className="section-title" style={{ marginBottom: '1rem' }}>About This Book</h2>
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem' }}>
          <p style={{ lineHeight: 1.8, color: 'var(--text-muted)' }}>{book.description}</p>
        </div>
      </section>

      {/* Reviews */}
      {book.reviews && book.reviews.length > 0 && (
        <section aria-labelledby="reviews-heading" style={{ marginBottom: '2.5rem' }}>
          <h2 id="reviews-heading" className="section-title" style={{ marginBottom: '1rem' }}>Customer Reviews</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {book.reviews.slice(0, 5).map(review => (
              <div key={review.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                  <StarRating rating={review.rating} />
                  {review.verified && <Badge variant="green">Verified Purchase</Badge>}
                  <span style={{ marginLeft: 'auto', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {review.user.firstName} {review.user.lastName[0]}.
                  </span>
                </div>
                {review.title && <p style={{ fontWeight: 600, marginBottom: '0.3rem' }}>{review.title}</p>}
                {review.body && <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{review.body}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section aria-labelledby="related-heading" style={{ marginBottom: '2.5rem' }}>
          <div className="section-header">
            <h2 id="related-heading" className="section-title">You May Also Like</h2>
          </div>
          <div className="books-strip">
            {related.map(b => <BookCard key={b.id} book={b} wishlistBookIds={wishlistIds} />)}
          </div>
        </section>
      )}
    </div>
  );
}
