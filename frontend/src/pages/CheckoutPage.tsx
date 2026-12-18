import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cartApi, orderApi, paymentApi, walletApi, addressApi } from '../api';
import { LoadingCenter } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { Address, PaymentMethod } from '../types';
import { useForm } from 'react-hook-form';

const PAYMENT_METHODS: { id: PaymentMethod; label: string; icon: string }[] = [
  { id: 'CREDIT_CARD', label: 'Credit Card', icon: '💳' },
  { id: 'DEBIT_CARD', label: 'Debit Card', icon: '💳' },
  { id: 'UPI', label: 'UPI', icon: '📱' },
  { id: 'NET_BANKING', label: 'Net Banking', icon: '🏦' },
  { id: 'WALLET', label: 'Wallet', icon: '👛' },
];

export function CheckoutPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();

  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [giftPointsToRedeem, setGiftPointsToRedeem] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [step, setStep] = useState<'review' | 'processing' | 'done'>('review');
  const [showAddressForm, setShowAddressForm] = useState(false);

  const { data: cartData, isLoading: cartLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: () => cartApi.get(),
  });

  const { data: addressesData, refetch: refetchAddresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: () => addressApi.getAll(),
  });

  const { data: walletData } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => walletApi.get(),
  });

  const addresses = addressesData?.data ?? [];
  const wallet = walletData?.data;
  const cart = cartData?.data;

  // Set default address on load
  React.useEffect(() => {
    const defaultAddr = addresses.find(a => a.isDefault);
    if (defaultAddr && !selectedAddressId) {
      setSelectedAddressId(defaultAddr.id);
    }
  }, [addresses]);

  const maxPointsRedeemable = wallet
    ? Math.min(wallet.balance, Math.floor((cart?.subtotal ?? 0) * 0.5 / wallet.toInrRate))
    : 0;
  const pointsDiscount = giftPointsToRedeem * (wallet?.toInrRate ?? 0.1);
  const finalTotal = Math.max(0, (cart?.subtotal ?? 0) - pointsDiscount);

  const { register: regAddr, handleSubmit: handleAddr, reset: resetAddr } = useForm<Omit<Address, 'id'>>();

  const createAddressMutation = useMutation({
    mutationFn: (data: Omit<Address, 'id'>) => addressApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['addresses'] });
      setSelectedAddressId(res.data.id);
      setShowAddressForm(false);
      resetAddr();
      toast.success('Address saved');
    },
    onError: () => toast.error('Failed to save address'),
  });

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      // 1. Create order
      const orderRes = await orderApi.create({
        addressId: selectedAddressId || undefined,
        paymentMethod,
        giftPointsToRedeem: giftPointsToRedeem > 0 ? giftPointsToRedeem : undefined,
        couponCode: couponCode || undefined,
      });
      const order = orderRes.data;

      // 2. Initiate payment
      const paymentRes = await paymentApi.initiate(order.id, paymentMethod);
      const payment = paymentRes.data;

      // 3. Confirm payment (mock)
      const confirmRes = await paymentApi.confirm(payment.id);
      return { order, payment, confirmed: confirmRes.data };
    },
    onSuccess: ({ order, confirmed }) => {
      qc.invalidateQueries({ queryKey: ['cart'] });
      qc.invalidateQueries({ queryKey: ['wallet'] });
      qc.invalidateQueries({ queryKey: ['library'] });
      if (confirmed.success) {
        navigate(`/order/${order.id}/confirmation`);
      } else {
        toast.error(`Payment failed: ${confirmed.message}`);
        navigate('/cart');
      }
    },
    onError: (err: any) => {
      const msg = err.response?.data?.error?.message ?? 'Checkout failed';
      toast.error(msg);
    },
  });

  if (cartLoading) return <div className="page-container"><LoadingCenter /></div>;
  if (!cart || cart.items.length === 0) {
    return (
      <div className="page-container" style={{ textAlign: 'center', padding: '4rem' }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Your cart is empty.</p>
        <Link to="/catalog" className="btn btn-primary">Browse Books</Link>
      </div>
    );
  }

  return (
    <div className="page-container">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <Link to="/cart">Cart</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">Checkout</span>
      </nav>

      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>Checkout</h1>

      <div className="checkout-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Step 1: Address */}
          <section className="checkout-step" aria-labelledby="address-step">
            <div className="checkout-step-header">
              <div className="checkout-step-number">1</div>
              <h2 className="checkout-step-title" id="address-step">Billing Address (Optional for Ebooks)</h2>
            </div>
            <div className="checkout-step-body">
              {addresses.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
                  {addresses.map(addr => (
                    <label key={addr.id} style={{ display: 'flex', gap: '0.75rem', padding: '0.875rem', background: selectedAddressId === addr.id ? 'var(--accent-dim)' : 'var(--bg-elevated)', border: `1px solid ${selectedAddressId === addr.id ? 'var(--accent)' : 'var(--border)'}`, borderRadius: 'var(--radius)', cursor: 'pointer' }}>
                      <input type="radio" name="address" value={addr.id} checked={selectedAddressId === addr.id} onChange={() => setSelectedAddressId(addr.id)} />
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{addr.firstName} {addr.lastName} <span className="badge badge-muted" style={{ marginLeft: '0.4rem' }}>{addr.label}</span></div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{addr.line1}, {addr.city}, {addr.state} — {addr.postalCode}</div>
                      </div>
                    </label>
                  ))}
                </div>
              )}

              <button className="btn btn-secondary btn-sm" onClick={() => setShowAddressForm(!showAddressForm)}>
                + Add Address
              </button>

              {showAddressForm && (
                <form onSubmit={handleAddr(d => createAddressMutation.mutate(d as any))} style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">First Name *</label>
                    <input className="form-input" {...regAddr('firstName', { required: true })} placeholder="First name" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name *</label>
                    <input className="form-input" {...regAddr('lastName', { required: true })} placeholder="Last name" />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Address Line 1 *</label>
                    <input className="form-input" {...regAddr('line1', { required: true })} placeholder="Street address" />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Address Line 2</label>
                    <input className="form-input" {...regAddr('line2')} placeholder="Apartment, suite, etc." />
                  </div>
                  <div className="form-group">
                    <label className="form-label">City *</label>
                    <input className="form-input" {...regAddr('city', { required: true })} placeholder="City" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">State *</label>
                    <input className="form-input" {...regAddr('state', { required: true })} placeholder="State" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Postal Code *</label>
                    <input className="form-input" {...regAddr('postalCode', { required: true })} placeholder="PIN code" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone</label>
                    <input className="form-input" {...regAddr('phone')} placeholder="+91-" type="tel" />
                  </div>
                  <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.75rem' }}>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={createAddressMutation.isPending}>Save Address</button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAddressForm(false)}>Cancel</button>
                  </div>
                </form>
              )}
            </div>
          </section>

          {/* Step 2: Gift Points */}
          {wallet && wallet.balance > 0 && (
            <section className="checkout-step" aria-labelledby="points-step">
              <div className="checkout-step-header">
                <div className="checkout-step-number">2</div>
                <h2 className="checkout-step-title" id="points-step">Gift Points</h2>
              </div>
              <div className="checkout-step-body">
                <div className="points-card" style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Available Points</div>
                      <div className="points-balance">{wallet.balance.toLocaleString()}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>= ₹{(wallet.balance * wallet.toInrRate).toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Max redeemable</div>
                      <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--accent)' }}>{maxPointsRedeemable.toLocaleString()}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>points (50% of order)</div>
                    </div>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Points to redeem (saves ₹{(giftPointsToRedeem * wallet.toInrRate).toFixed(0)})</label>
                  <input
                    className="form-input"
                    type="number"
                    min={0}
                    max={maxPointsRedeemable}
                    value={giftPointsToRedeem || ''}
                    onChange={e => setGiftPointsToRedeem(Math.min(maxPointsRedeemable, parseInt(e.target.value) || 0))}
                    placeholder={`0 – ${maxPointsRedeemable}`}
                  />
                </div>
              </div>
            </section>
          )}

          {/* Step 3: Coupon */}
          <section className="checkout-step" aria-labelledby="coupon-step">
            <div className="checkout-step-header">
              <div className="checkout-step-number">{wallet && wallet.balance > 0 ? 3 : 2}</div>
              <h2 className="checkout-step-title" id="coupon-step">Coupon Code</h2>
            </div>
            <div className="checkout-step-body">
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <input
                  className="form-input"
                  placeholder="Enter coupon code (e.g. WELCOME20)"
                  value={couponCode}
                  onChange={e => setCouponCode(e.target.value.toUpperCase())}
                  style={{ maxWidth: '240px' }}
                />
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Try: WELCOME20, SAVE50, READER10</p>
            </div>
          </section>

          {/* Step 4: Payment */}
          <section className="checkout-step" aria-labelledby="payment-step">
            <div className="checkout-step-header">
              <div className="checkout-step-number">{wallet && wallet.balance > 0 ? 4 : 3}</div>
              <h2 className="checkout-step-title" id="payment-step">Payment Method</h2>
            </div>
            <div className="checkout-step-body">
              <div className="payment-method-grid" role="radiogroup" aria-label="Payment methods">
                {PAYMENT_METHODS.map(method => (
                  <div
                    key={method.id}
                    className={`payment-method-card ${paymentMethod === method.id ? 'selected' : ''}`}
                    onClick={() => setPaymentMethod(method.id)}
                    role="radio"
                    aria-checked={paymentMethod === method.id}
                    tabIndex={0}
                    onKeyDown={e => e.key === 'Enter' && setPaymentMethod(method.id)}
                  >
                    <div className="payment-method-icon">{method.icon}</div>
                    <span>{method.label}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginTop: '1rem', padding: '0.875rem', background: 'var(--blue-dim)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 'var(--radius)', fontSize: '0.82rem', color: 'var(--blue)' }}>
                🔒 This is a sandbox payment. No real charges will be made.
              </div>
            </div>
          </section>
        </div>

        {/* Order Summary */}
        <aside className="cart-summary" aria-label="Order summary">
          <h2 style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: '1rem' }}>Order Summary</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem', maxHeight: '200px', overflowY: 'auto' }}>
            {cart.items.map(item => (
              <div key={item.id} style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
                <img src={item.book.coverImageUrl} alt="" style={{ width: '40px', height: '60px', objectFit: 'cover', borderRadius: '4px' }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.82rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.book.title}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>₹{item.unitPrice.toLocaleString('en-IN')}</div>
                </div>
              </div>
            ))}
          </div>

          <hr className="divider" />

          <div className="summary-row">
            <span>Subtotal</span>
            <span>₹{cart.subtotal.toLocaleString('en-IN')}</span>
          </div>
          {giftPointsToRedeem > 0 && (
            <div className="summary-row summary-discount">
              <span>Gift Points Discount</span>
              <span>-₹{pointsDiscount.toFixed(0)}</span>
            </div>
          )}
          <div className="summary-row">
            <span>Tax</span>
            <span style={{ color: 'var(--green)' }}>₹0 (Digital)</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <span style={{ color: 'var(--accent)' }}>₹{finalTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</span>
          </div>

          <button
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1.25rem', padding: '0.875rem' }}
            onClick={() => checkoutMutation.mutate()}
            disabled={checkoutMutation.isPending}
          >
            {checkoutMutation.isPending ? '⏳ Processing…' : `Pay ₹${finalTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`}
          </button>

          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.75rem', textAlign: 'center' }}>
            🔒 Secure mock payment · No real charges
          </p>
        </aside>
      </div>
    </div>
  );
}
