import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cartApi } from '../api';
import { LoadingCenter, EmptyState, PriceDisplay } from '../components/ui';
import { useAuth } from '../features/auth/AuthContext';
import { useToast } from '../components/ui/Toast';

export function CartPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => cartApi.get(),
    enabled: isAuthenticated,
  });

  const removeMutation = useMutation({
    mutationFn: (itemId: string) => cartApi.removeItem(itemId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); toast.success('Item removed from cart'); },
    onError: () => toast.error('Failed to remove item'),
  });

  const clearMutation = useMutation({
    mutationFn: () => cartApi.clear(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); toast.success('Cart cleared'); },
  });

  if (!isAuthenticated) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <div className="empty-icon">🛒</div>
          <h2 className="empty-title">Your cart awaits</h2>
          <p className="empty-text">Sign in to view your cart and checkout.</p>
          <Link to="/login" className="btn btn-primary">Sign In</Link>
        </div>
      </div>
    );
  }

  if (isLoading) return <div className="page-container"><LoadingCenter /></div>;

  const cart = data?.data;

  if (!cart || cart.items.length === 0) {
    return (
      <div className="page-container">
        <EmptyState
          icon="🛒"
          title="Your cart is empty"
          text="Add some ebooks to get started!"
          action={<Link to="/catalog" className="btn btn-primary">Browse Books</Link>}
        />
      </div>
    );
  }

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">Cart</span>
      </nav>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Shopping Cart ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})</h1>
        <button className="btn btn-ghost btn-sm" onClick={() => clearMutation.mutate()} disabled={clearMutation.isPending}>
          Clear Cart
        </button>
      </div>

      <div className="cart-layout">
        {/* Items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          {cart.items.map(item => (
            <article key={item.id} className="cart-item">
              <Link to={`/book/${item.bookId}`}>
                <img
                  src={item.book.coverImageUrl}
                  alt={`Cover of ${item.book.title}`}
                  className="cart-item-cover"
                />
              </Link>
              <div className="cart-item-info">
                <Link to={`/book/${item.bookId}`}>
                  <h3 className="cart-item-title">{item.book.title}</h3>
                </Link>
                <p className="cart-item-author">{item.book.author?.name}</p>
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                  <span className="badge badge-blue">{item.format}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--green)' }}>⚡ Instant Access</span>
                </div>
                <div className="cart-item-price">
                  <PriceDisplay price={item.unitPrice} originalPrice={item.book.originalPrice} />
                </div>
              </div>
              <button
                className="btn btn-ghost btn-icon"
                onClick={() => removeMutation.mutate(item.id)}
                disabled={removeMutation.isPending}
                aria-label={`Remove ${item.book.title} from cart`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>
                </svg>
              </button>
            </article>
          ))}
        </div>

        {/* Summary */}
        <aside className="cart-summary" aria-label="Order summary">
          <h2 style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '1rem' }}>Order Summary</h2>
          <div className="summary-row">
            <span>Subtotal ({cart.itemCount} items)</span>
            <span>₹{cart.subtotal.toLocaleString('en-IN')}</span>
          </div>
          <div className="summary-row">
            <span style={{ color: 'var(--green)' }}>Instant Delivery</span>
            <span style={{ color: 'var(--green)' }}>FREE</span>
          </div>
          <hr className="divider" />
          <div className="summary-row total">
            <span>Total</span>
            <span style={{ color: 'var(--accent)' }}>₹{cart.subtotal.toLocaleString('en-IN')}</span>
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1rem', padding: '0.875rem' }}
            onClick={() => navigate('/checkout')}
          >
            Proceed to Checkout →
          </button>

          <div style={{ marginTop: '1rem', padding: '0.875rem', background: 'var(--green-dim)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 'var(--radius)', fontSize: '0.82rem', color: 'var(--green)' }}>
            ⚡ All ebooks are delivered instantly after purchase
          </div>
        </aside>
      </div>
    </div>
  );
}
