import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../features/auth/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { cartApi } from '../../api';

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const { data: cartData } = useQuery({
    queryKey: ['cart'],
    queryFn: () => cartApi.get(),
    enabled: isAuthenticated,
    staleTime: 30000,
  });

  const cartCount = cartData?.data?.itemCount ?? 0;

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  }

  return (
    <header className="header" role="banner">
      <div className="container header-inner">
        <Link to="/" className="logo" aria-label="BookVerse Home">
          <span className="logo-icon" aria-hidden="true">📚</span>
          <span>BookVerse</span>
        </Link>

        <form className="search-bar" onSubmit={handleSearch} role="search">
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search titles, authors, ISBN..."
            aria-label="Search books"
          />
          <button type="submit" aria-label="Search">Search</button>
        </form>

        <nav className="header-nav" aria-label="User navigation">
          {isAuthenticated ? (
            <>
              <Link to="/orders" className="header-nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                <span>Orders</span>
              </Link>
              <Link to="/wishlist" className="header-nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span>Wishlist</span>
              </Link>
              <Link to="/library" className="header-nav-item">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <span>Library</span>
              </Link>
              <div style={{ position: 'relative' }}>
                <button className="header-nav-item" onClick={() => setUserMenuOpen(!userMenuOpen)} aria-expanded={userMenuOpen} aria-haspopup="menu">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span>{user?.firstName}</span>
                </button>
                {userMenuOpen && (
                  <div role="menu" style={{ position: 'absolute', right: 0, top: '100%', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '0.5rem', minWidth: '160px', zIndex: 200, boxShadow: 'var(--shadow)' }}>
                    <Link to="/profile" role="menuitem" style={{ display: 'block', padding: '0.5rem 0.75rem', fontSize: '0.875rem', borderRadius: 'var(--radius-sm)' }} onClick={() => setUserMenuOpen(false)}>Profile</Link>
                    <Link to="/profile/wallet" role="menuitem" style={{ display: 'block', padding: '0.5rem 0.75rem', fontSize: '0.875rem', borderRadius: 'var(--radius-sm)' }} onClick={() => setUserMenuOpen(false)}>Wallet & Points</Link>
                    <Link to="/profile/addresses" role="menuitem" style={{ display: 'block', padding: '0.5rem 0.75rem', fontSize: '0.875rem', borderRadius: 'var(--radius-sm)' }} onClick={() => setUserMenuOpen(false)}>Addresses</Link>
                    <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '0.25rem 0' }} />
                    <button role="menuitem" onClick={() => { logout(); setUserMenuOpen(false); navigate('/'); }} style={{ display: 'block', width: '100%', textAlign: 'left', padding: '0.5rem 0.75rem', fontSize: '0.875rem', borderRadius: 'var(--radius-sm)', color: 'var(--red)' }}>Logout</button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">Sign In</Link>
          )}

          <Link to="/cart" className="header-nav-item" aria-label={`Cart with ${cartCount} items`} style={{ position: 'relative' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <span>Cart</span>
            {cartCount > 0 && <span className="cart-badge" aria-hidden="true">{cartCount > 9 ? '9+' : cartCount}</span>}
          </Link>
        </nav>
      </div>
    </header>
  );
}
