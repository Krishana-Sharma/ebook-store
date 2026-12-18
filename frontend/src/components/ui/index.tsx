import React from 'react';

interface StarRatingProps {
  rating: number;
  count?: number;
  size?: 'sm' | 'md' | 'lg';
}

export function StarRating({ rating, count, size = 'md' }: StarRatingProps) {
  return (
    <div className={`stars ${size === 'lg' ? 'stars-lg' : ''}`} aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map(i => (
        <svg key={i} viewBox="0 0 20 20" aria-hidden="true"
          style={{ color: i <= rating ? 'var(--accent)' : i <= rating + 0.5 ? 'var(--accent)' : 'var(--border-light)', opacity: i > rating && i <= rating + 0.5 ? 0.6 : 1 }}>
          <path d="M10 1l2.39 4.84 5.34.78-3.87 3.77.91 5.32L10 13.27l-4.77 2.44.91-5.32L2.27 6.62l5.34-.78L10 1z" />
        </svg>
      ))}
      {count !== undefined && <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.2rem' }}>({count.toLocaleString()})</span>}
    </div>
  );
}

export function Spinner({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return <div className={`spinner ${size === 'sm' ? 'spinner-sm' : ''}`} role="status" aria-label="Loading" />;
}

export function LoadingCenter() {
  return <div className="loading-center"><Spinner /></div>;
}

interface BadgeProps { variant?: 'accent' | 'green' | 'red' | 'blue' | 'purple' | 'muted'; children: React.ReactNode; }
export function Badge({ variant = 'muted', children }: BadgeProps) {
  return <span className={`badge badge-${variant}`}>{children}</span>;
}

export function PriceDisplay({ price, originalPrice, currency = '₹' }: { price?: number; originalPrice?: number; currency?: string }) {
  const safePrice = price ?? 0;
  const hasDiscount = originalPrice != null && originalPrice > safePrice;
  const discountPct = hasDiscount ? Math.round((1 - safePrice / originalPrice!) * 100) : 0;
  return (
    <div className="book-card-price-main">
      <span className="price-current">{currency}{safePrice.toLocaleString('en-IN')}</span>
      {hasDiscount && (
        <>
          <span className="price-original">{currency}{originalPrice!.toLocaleString('en-IN')}</span>
          <span className="price-discount">{discountPct}% off</span>
        </>
      )}
    </div>
  );
}

export function FormatBadge({ format }: { format: string }) {
  const colors: Record<string, string> = { EPUB: 'blue', PDF: 'green', MOBI: 'purple', AZW: 'accent' };
  return <Badge variant={(colors[format] ?? 'muted') as 'blue'}>{format}</Badge>;
}

export function Skeleton({ width, height, className = '' }: { width?: string; height?: string; className?: string }) {
  return <div className={`skeleton ${className}`} style={{ width, height }} aria-hidden="true" />;
}

export function EmptyState({ icon = '📚', title, text, action }: { icon?: string; title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <h3 className="empty-title">{title}</h3>
      {text && <p className="empty-text">{text}</p>}
      {action}
    </div>
  );
}

export function Modal({ isOpen, onClose, title, children, footer }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode }) {
  if (!isOpen) return null;
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal">
        <div className="modal-header">
          <h2 style={{ fontSize: '1rem', fontWeight: 700 }}>{title}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
