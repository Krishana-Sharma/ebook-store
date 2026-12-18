import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { addressApi, walletApi } from '../api';
import { useAuth } from '../features/auth/AuthContext';
import { LoadingCenter, Badge } from '../components/ui';
import { useToast } from '../components/ui/Toast';
import { useForm } from 'react-hook-form';
import { Address } from '../types';

export function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="page-container" style={{ maxWidth: '640px' }}>
      <nav className="breadcrumb">
        <Link to="/">Home</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">Profile</span>
      </nav>

      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>My Profile</h1>

      <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', marginBottom: '1.25rem' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: 'var(--accent-dim)', border: '2px solid var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 700, color: 'var(--accent)', flexShrink: 0 }}>
            {user?.firstName?.[0]?.toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700 }}>{user?.firstName} {user?.lastName}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{user?.email}</div>
            <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.3rem' }}>
              {user?.roles.map(r => <Badge key={r} variant="accent">{r}</Badge>)}
            </div>
          </div>
        </div>
        {user?.phone && <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>📱 {user.phone}</div>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.875rem' }}>
        {[
          { to: '/orders', icon: '📦', label: 'Order History' },
          { to: '/library', icon: '📖', label: 'My Library' },
          { to: '/wishlist', icon: '❤️', label: 'Wishlist' },
          { to: '/profile/wallet', icon: '🎁', label: 'Wallet & Points' },
          { to: '/profile/addresses', icon: '📍', label: 'Addresses' },
        ].map(item => (
          <Link key={item.to} to={item.to} style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '1rem 1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', fontWeight: 600, transition: 'all 0.2s' }}>
            <span style={{ fontSize: '1.5rem' }}>{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

export function AddressesPage() {
  const toast = useToast();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Omit<Address, 'id'>>();

  const { data, isLoading } = useQuery({ queryKey: ['addresses'], queryFn: () => addressApi.getAll() });

  const createMutation = useMutation({
    mutationFn: (d: Omit<Address, 'id'>) => addressApi.create(d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['addresses'] }); reset(); setShowForm(false); toast.success('Address added'); },
    onError: () => toast.error('Failed to save address'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => addressApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['addresses'] }); toast.success('Address deleted'); },
  });

  if (isLoading) return <div className="page-container"><LoadingCenter /></div>;
  const addresses = data?.data ?? [];

  return (
    <div className="page-container" style={{ maxWidth: '640px' }}>
      <nav className="breadcrumb">
        <Link to="/profile">Profile</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">Addresses</span>
      </nav>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: '1.4rem', fontWeight: 700 }}>My Addresses</h1>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(!showForm)}>+ Add Address</button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit(d => createMutation.mutate(d as any))} style={{ background: 'var(--bg-card)', border: '1px solid var(--accent)', borderRadius: 'var(--radius-lg)', padding: '1.5rem', marginBottom: '1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <div className="form-group">
            <label className="form-label">First Name *</label>
            <input className="form-input" {...register('firstName', { required: true })} />
          </div>
          <div className="form-group">
            <label className="form-label">Last Name *</label>
            <input className="form-input" {...register('lastName', { required: true })} />
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Address Line 1 *</label>
            <input className="form-input" {...register('line1', { required: true })} />
          </div>
          <div className="form-group" style={{ gridColumn: '1 / -1' }}>
            <label className="form-label">Line 2</label>
            <input className="form-input" {...register('line2')} />
          </div>
          <div className="form-group">
            <label className="form-label">City *</label>
            <input className="form-input" {...register('city', { required: true })} />
          </div>
          <div className="form-group">
            <label className="form-label">State *</label>
            <input className="form-input" {...register('state', { required: true })} />
          </div>
          <div className="form-group">
            <label className="form-label">Postal Code *</label>
            <input className="form-input" {...register('postalCode', { required: true })} />
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input className="form-input" {...register('phone')} type="tel" />
          </div>
          <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '0.75rem' }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={createMutation.isPending}>Save</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setShowForm(false); reset(); }}>Cancel</button>
          </div>
        </form>
      )}

      {addresses.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No addresses saved.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
          {addresses.map(addr => (
            <div key={addr.id} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ fontWeight: 600, marginBottom: '0.3rem' }}>{addr.firstName} {addr.lastName} <Badge variant="muted">{addr.label}</Badge> {addr.isDefault && <Badge variant="green">Default</Badge>}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{addr.line1}{addr.line2 ? `, ${addr.line2}` : ''}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{addr.city}, {addr.state} — {addr.postalCode}, {addr.country}</div>
                {addr.phone && <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>📱 {addr.phone}</div>}
              </div>
              <button className="btn btn-ghost btn-sm" style={{ color: 'var(--red)' }} onClick={() => deleteMutation.mutate(addr.id)}>Delete</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function WalletPage() {
  const { data: walletData, isLoading: walletLoading } = useQuery({ queryKey: ['wallet'], queryFn: () => walletApi.get() });
  const { data: txData, isLoading: txLoading } = useQuery({ queryKey: ['wallet-txs'], queryFn: () => walletApi.getTransactions() });

  if (walletLoading) return <div className="page-container"><LoadingCenter /></div>;
  const wallet = walletData?.data;
  const txs = txData?.data ?? [];

  return (
    <div className="page-container" style={{ maxWidth: '640px' }}>
      <nav className="breadcrumb">
        <Link to="/profile">Profile</Link>
        <span className="breadcrumb-sep">/</span>
        <span aria-current="page">Wallet & Points</span>
      </nav>

      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>Wallet & Gift Points</h1>

      {wallet && (
        <div className="points-card" style={{ marginBottom: '1.5rem' }}>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>Available Balance</div>
          <div className="points-balance">{wallet.balance.toLocaleString()}<span style={{ fontSize: '1rem', fontWeight: 400, color: 'var(--text-muted)' }}> pts</span></div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.3rem' }}>
            ≈ ₹{(wallet.balance * wallet.toInrRate).toLocaleString('en-IN', { maximumFractionDigits: 0 })} value
          </div>
          <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Rate: 100 points = ₹{(100 * wallet.toInrRate).toFixed(0)} · Earn 1 point per ₹1 spent
          </div>
        </div>
      )}

      <h2 style={{ fontWeight: 600, marginBottom: '0.875rem' }}>Transaction History</h2>
      {txLoading ? <LoadingCenter /> : txs.length === 0 ? (
        <p style={{ color: 'var(--text-muted)' }}>No transactions yet.</p>
      ) : (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          {txs.map(tx => (
            <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.875rem 1.25rem', borderBottom: '1px solid var(--border)' }}>
              <div>
                <div style={{ fontWeight: 500, fontSize: '0.9rem' }}>{tx.notes ?? tx.type}</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{new Date(tx.createdAt).toLocaleDateString('en-IN')}</div>
              </div>
              <div style={{ fontWeight: 700, color: tx.points > 0 ? 'var(--green)' : 'var(--red)' }}>
                {tx.points > 0 ? '+' : ''}{tx.points.toLocaleString()} pts
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
