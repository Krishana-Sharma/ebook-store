import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Sidebar } from '../components/layout/Sidebar';
import { useAuth } from '../features/auth/AuthContext';
import { Link, useLocation } from 'react-router-dom';

export function RootLayout() {
  return (
    <>
      <Header />
      <Outlet />
    </>
  );
}

export function CatalogLayout() {
  return (
    <>
      <div className="layout">
        <Sidebar />
        <main className="main-content" id="main-content">
          <Outlet />
        </main>
      </div>
    </>
  );
}

export function AuthLayout() {
  return <Outlet />;
}

export function ProtectedLayout() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return (
      <div className="auth-page">
        <div className="auth-card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🔒</div>
          <h2 style={{ marginBottom: '0.5rem' }}>Sign In Required</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>Please sign in to access this page.</p>
          <Link
            to="/login"
            state={{ from: location.pathname }}
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
