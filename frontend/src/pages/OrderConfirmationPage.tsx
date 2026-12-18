import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { orderApi } from '../api';
import { LoadingCenter, Badge } from '../components/ui';

export function OrderConfirmationPage() {
  const { orderId } = useParams<{ orderId: string }>();

  const { data, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderApi.getById(orderId!),
    enabled: !!orderId,
  });

  if (isLoading) return <div className="page-container"><LoadingCenter /></div>;
  const order = data?.data;
  if (!order) return <div className="page-container"><p>Order not found.</p></div>;

  return (
    <div className="page-container" style={{ maxWidth: '640px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', padding: '2rem 0' }}>
        <div className="confirmation-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '0.5rem' }}>Purchase Complete!</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          Your ebooks are now available in your library.
        </p>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-dim)' }}>Order #{order.orderNumber}</p>
      </div>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', marginBottom: '1.5rem' }}>
        <h2 style={{ fontWeight: 600, marginBottom: '1rem', fontSize: '1rem' }}>Order Details</h2>
        {order.items.map(item => (
          <div key={item.id} className="order-item-row">
            <img src={item.book.coverImageUrl} alt="" className="order-item-cover" />
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.book.title}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{item.book.author?.name}</div>
              <Badge variant="blue">{item.format}</Badge>
            </div>
            <div style={{ marginLeft: 'auto', fontWeight: 700 }}>₹{item.total.toLocaleString('en-IN')}</div>
          </div>
        ))}

        <hr className="divider" />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1rem' }}>
          <span>Total Paid</span>
          <span style={{ color: 'var(--accent)' }}>₹{order.total.toLocaleString('en-IN')}</span>
        </div>
        {order.giftPointsDiscount > 0 && (
          <div style={{ fontSize: '0.82rem', color: 'var(--green)', marginTop: '0.4rem' }}>
            🎁 {order.giftPointsRedeemed.toLocaleString()} gift points redeemed (saved ₹{order.giftPointsDiscount.toFixed(0)})
          </div>
        )}
      </div>

      <div style={{ background: 'var(--green-dim)', border: '1px solid rgba(34,197,94,0.3)', borderRadius: 'var(--radius)', padding: '1rem', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
        <span style={{ fontSize: '1.5rem' }}>⚡</span>
        <div>
          <div style={{ fontWeight: 600, color: 'var(--green)' }}>Instant Access Granted</div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>You can now read or download your ebook from your library.</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link to="/library" className="btn btn-primary" style={{ flex: 1 }}>Go to My Library</Link>
        <Link to={`/orders/${orderId}`} className="btn btn-secondary" style={{ flex: 1 }}>View Order</Link>
        <Link to="/catalog" className="btn btn-secondary" style={{ flex: 1 }}>Continue Shopping</Link>
      </div>
    </div>
  );
}
