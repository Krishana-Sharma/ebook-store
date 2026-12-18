import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderApi, cartApi } from '../api';
import { LoadingCenter, EmptyState, Badge } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { OrderStatus, PaymentStatus } from '../types';

function statusBadge(status: OrderStatus) {
  const map: Record<OrderStatus, 'green' | 'accent' | 'red' | 'muted'> = {
    CONFIRMED: 'green', PENDING: 'accent', CANCELLED: 'red', REFUNDED: 'muted',
  };
  return <Badge variant={map[status] ?? 'muted'}>{status}</Badge>;
}

function paymentBadge(status: PaymentStatus) {
  const map: Record<PaymentStatus, 'green' | 'accent' | 'red' | 'blue' | 'muted'> = {
    SUCCESS: 'green', INITIATED: 'accent', FAILED: 'red', PROCESSING: 'blue', CANCELLED: 'muted', REFUNDED: 'muted',
  };
  return <Badge variant={map[status] ?? 'muted'}>{status}</Badge>;
}

export function OrdersPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: () => orderApi.getAll(),
  });

  const toast = useToast();
  const qc = useQueryClient();

  const buyAgainMutation = useMutation({
    mutationFn: (bookId: string) => cartApi.addItem(bookId),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cart'] }); toast.success('Added to cart'); },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message ?? 'Failed';
      if (msg.includes('own')) toast.info('You already own this ebook');
      else if (msg.includes('cart')) toast.info('Already in cart');
      else toast.error(msg);
    },
  });

  if (isLoading) return <div className="page-container"><LoadingCenter /></div>;
  const orders = data?.data ?? [];

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">Order History</span>
      </nav>

      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>Order History</h1>

      {orders.length === 0 ? (
        <EmptyState icon="📦" title="No orders yet" text="Your orders will appear here after purchase." action={<Link to="/catalog" className="btn btn-primary">Start Shopping</Link>} />
      ) : (
        orders.map(order => (
          <article key={order.id} className="order-card" aria-label={`Order ${order.orderNumber}`}>
            <div className="order-card-header">
              <div>
                <span className="order-number">#{order.orderNumber}</span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginLeft: '0.75rem' }}>
                  {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                {statusBadge(order.status)}
                {paymentBadge(order.paymentStatus)}
              </div>
            </div>
            <div className="order-card-body">
              {order.items.map(item => (
                <div key={item.id} className="order-item-row">
                  <img src={item.book.coverImageUrl} alt="" className="order-item-cover" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <Link to={`/book/${item.bookId}`} style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.book.title}</Link>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{item.book.author?.name}</div>
                    <Badge variant="blue">{item.format}</Badge>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexShrink: 0 }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => buyAgainMutation.mutate(item.bookId)}
                      disabled={buyAgainMutation.isPending}
                    >
                      Buy Again
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div className="order-card-footer">
              <span style={{ fontWeight: 700 }}>Total: <span style={{ color: 'var(--accent)' }}>₹{order.total.toLocaleString('en-IN')}</span></span>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <Link to={`/orders/${order.id}`} className="btn btn-secondary btn-sm">View Order</Link>
                {order.paymentStatus === 'SUCCESS' && (
                  <Link to="/library" className="btn btn-primary btn-sm">Go to Library</Link>
                )}
              </div>
            </div>
          </article>
        ))
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const toast = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => orderApi.getById(orderId!),
    enabled: !!orderId,
  });

  const cancelMutation = useMutation({
    mutationFn: () => orderApi.cancel(orderId!),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['order', orderId] }); qc.invalidateQueries({ queryKey: ['orders'] }); toast.success('Order cancelled'); },
    onError: () => toast.error('Cannot cancel this order'),
  });

  if (isLoading) return <div className="page-container"><LoadingCenter /></div>;
  const order = data?.data;
  if (!order) return <div className="page-container"><p>Order not found.</p></div>;

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <Link to="/orders">Orders</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">#{order.orderNumber}</span>
      </nav>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700 }}>Order #{order.orderNumber}</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {statusBadge(order.status)}
          {paymentBadge(order.paymentStatus)}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '1.5rem' }}>
        <div>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
            {order.items.map(item => (
              <div key={item.id} className="order-item-row" style={{ padding: '1.25rem', borderBottom: '1px solid var(--border)' }}>
                <img src={item.book.coverImageUrl} alt="" className="order-item-cover" />
                <div style={{ flex: 1 }}>
                  <Link to={`/book/${item.bookId}`} style={{ fontWeight: 600 }}>{item.book.title}</Link>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{item.book.author?.name}</div>
                  <Badge variant="blue">{item.format}</Badge>
                </div>
                <div style={{ fontWeight: 700 }}>₹{item.total.toLocaleString('en-IN')}</div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', marginBottom: '1rem' }}>
            <h2 style={{ fontWeight: 600, marginBottom: '1rem' }}>Summary</h2>
            <div className="summary-row"><span>Subtotal</span><span>₹{order.subtotal.toLocaleString('en-IN')}</span></div>
            {order.giftPointsDiscount > 0 && <div className="summary-row summary-discount"><span>Gift Points</span><span>-₹{order.giftPointsDiscount.toFixed(0)}</span></div>}
            {order.couponDiscount > 0 && <div className="summary-row summary-discount"><span>Coupon</span><span>-₹{order.couponDiscount.toFixed(0)}</span></div>}
            <div className="summary-row total"><span>Total</span><span style={{ color: 'var(--accent)' }}>₹{order.total.toLocaleString('en-IN')}</span></div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {order.paymentStatus === 'SUCCESS' && <Link to="/library" className="btn btn-primary">Open Library</Link>}
            {['PENDING', 'CONFIRMED'].includes(order.status) && (
              <button className="btn btn-danger" onClick={() => cancelMutation.mutate()} disabled={cancelMutation.isPending}>
                {cancelMutation.isPending ? '…' : 'Cancel Order'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
