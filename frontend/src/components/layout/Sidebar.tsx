import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { catalogApi } from '../../api';
import { useAuth } from '../../features/auth/AuthContext';

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => catalogApi.getCategories(),
    staleTime: 5 * 60 * 1000,
  });

  const categories = categoriesData?.data ?? [];

  return (
    <aside className="sidebar" aria-label="Category navigation">
      <div className="sidebar-section">
        <div className="sidebar-title">Browse</div>
        <Link to="/catalog" className={`sidebar-item ${location.pathname === '/catalog' && !location.search ? 'active' : ''}`}>
          <span aria-hidden="true">📚</span> All Books
        </Link>
        <Link to="/catalog?featured=true" className={`sidebar-item ${location.search.includes('featured=true') ? 'active' : ''}`}>
          <span aria-hidden="true">⭐</span> Featured
        </Link>
        <Link to="/catalog?bestSeller=true" className={`sidebar-item ${location.search.includes('bestSeller=true') ? 'active' : ''}`}>
          <span aria-hidden="true">🏆</span> Best Sellers
        </Link>
        <Link to="/catalog?newLaunch=true" className={`sidebar-item ${location.search.includes('newLaunch=true') ? 'active' : ''}`}>
          <span aria-hidden="true">🆕</span> New Launches
        </Link>
      </div>

      <div className="sidebar-section">
        <div className="sidebar-title">Categories</div>
        {categories.map(cat => (
          <button
            key={cat.id}
            className={`sidebar-item ${location.pathname === `/catalog/category/${cat.id}` ? 'active' : ''}`}
            onClick={() => navigate(`/catalog/category/${cat.id}`)}
            aria-current={location.pathname === `/catalog/category/${cat.id}` ? 'page' : undefined}
          >
            {cat.name}
          </button>
        ))}
      </div>
    </aside>
  );
}

export function MobileNav() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const links = [
    { to: '/', icon: '🏠', label: 'Home' },
    { to: '/catalog', icon: '📚', label: 'Catalog' },
    { to: '/cart', icon: '🛒', label: 'Cart' },
    isAuthenticated
      ? { to: '/library', icon: '📖', label: 'Library' }
      : { to: '/login', icon: '👤', label: 'Sign In' },
  ];

  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <div className="mobile-nav-inner">
        {links.map(link => (
          <Link
            key={link.to}
            to={link.to}
            className={`mobile-nav-item ${location.pathname === link.to ? 'active' : ''}`}
            aria-current={location.pathname === link.to ? 'page' : undefined}
          >
            <span aria-hidden="true" style={{ fontSize: '1.25rem' }}>{link.icon}</span>
            <span>{link.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
