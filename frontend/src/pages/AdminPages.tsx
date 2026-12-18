import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LoadingCenter } from '../components/ui';
import api from '../api/client';

function useAdminData() {
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => api.get('/admin/users').then(r => r.data),
  });
  const { data: ordersData, isLoading: ordersLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => api.get('/admin/orders').then(r => r.data),
  });
  return { usersData, ordersData, usersLoading, ordersLoading };
}

export function AdminDashboard() {
  const { usersData, ordersData, usersLoading, ordersLoading } = useAdminData();

  const users = usersData?.data ?? [];
  const orders = ordersData?.data ?? [];
  const revenue = orders.filter((o: any) => o.paymentStatus === 'SUCCESS').reduce((sum: number, o: any) => sum + o.total, 0);

  return (
    <div className="page-container">
      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>Admin Dashboard</h1>

      <div className="admin-stats">
        <div className="stat-card">
          <div className="stat-value">{usersLoading ? '…' : users.length}</div>
          <div className="stat-label">Total Users</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{ordersLoading ? '…' : orders.length}</div>
          <div className="stat-label">Total Orders</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">₹{ordersLoading ? '…' : revenue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</div>
          <div className="stat-label">Total Revenue</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{ordersLoading ? '…' : orders.filter((o: any) => o.paymentStatus === 'SUCCESS').length}</div>
          <div className="stat-label">Successful Orders</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
        <Link to="/admin/books" style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', fontWeight: 600 }}>
          <span style={{ fontSize: '1.5rem' }}>📚</span> Manage Books
        </Link>
        <Link to="/admin/orders" style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', fontWeight: 600 }}>
          <span style={{ fontSize: '1.5rem' }}>📦</span> Manage Orders
        </Link>
        <Link to="/admin/users" style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', fontWeight: 600 }}>
          <span style={{ fontSize: '1.5rem' }}>👥</span> Manage Users
        </Link>
        <Link to="/catalog" style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '1.25rem', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', fontWeight: 600 }}>
          <span style={{ fontSize: '1.5rem' }}>🛍️</span> View Store
        </Link>
      </div>
    </div>
  );
}

export function AdminUsersPage() {
  const { usersData, usersLoading } = useAdminData();
  const users = usersData?.data ?? [];

  return (
    <div className="page-container">
      <nav className="breadcrumb"><Link to="/admin">Admin</Link><span className="breadcrumb-sep">/</span><span>Users</span></nav>
      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>Users ({users.length})</h1>

      {usersLoading ? <LoadingCenter /> : (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user: any) => (
                  <tr key={user.id}>
                    <td>{user.firstName} {user.lastName}</td>
                    <td>{user.email}</td>
                    <td><span className={`badge badge-${user.status === 'ACTIVE' ? 'green' : 'red'}`}>{user.status}</span></td>
                    <td>{new Date(user.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminOrdersPage() {
  const { ordersData, ordersLoading } = useAdminData();
  const orders = ordersData?.data ?? [];

  return (
    <div className="page-container">
      <nav className="breadcrumb"><Link to="/admin">Admin</Link><span className="breadcrumb-sep">/</span><span>Orders</span></nav>
      <h1 style={{ fontSize: '1.4rem', fontWeight: 700, marginBottom: '1.5rem' }}>Orders ({orders.length})</h1>

      {ordersLoading ? <LoadingCenter /> : (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order: any) => (
                  <tr key={order.id}>
                    <td style={{ fontWeight: 600, color: 'var(--accent)' }}>#{order.orderNumber}</td>
                    <td>{order.user?.firstName} {order.user?.lastName}</td>
                    <td>₹{order.total.toLocaleString('en-IN')}</td>
                    <td><span className={`badge badge-${order.status === 'CONFIRMED' ? 'green' : order.status === 'PENDING' ? 'accent' : 'red'}`}>{order.status}</span></td>
                    <td><span className={`badge badge-${order.paymentStatus === 'SUCCESS' ? 'green' : 'muted'}`}>{order.paymentStatus}</span></td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{new Date(order.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
